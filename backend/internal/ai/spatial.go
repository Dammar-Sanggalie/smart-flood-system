package ai

import (
	"math"
	"strings"

	"smartflood/backend/internal/calculation"
	"smartflood/backend/internal/models"
)

// EstimateObservedCelerity measures true wavefront speed (cm/s) between upstream S1 and spillway S2.
// It combines:
//  1) Direct Crest-to-S2 Time-of-Flight (t_S2_wet - t_S1_crest), accurate even on steady ramps
//  2) Lagged Pearson cross-correlation across levels (S1 vs S2) for continuous wave trains
func EstimateObservedCelerity(valid []models.SensorReading, distS1ToS2Cm, stepSeconds, crestCm float64) (celerityCmPerSec, bestCorr float64) {
	n := len(valid)
	if n < 4 || distS1ToS2Cm <= 0 || stepSeconds <= 0 {
		return 0, 0
	}

	// Stage 1: Direct Wavefront Arrival Time-of-Flight (Crest crossing at S1 -> Wetting at S2)
	t1Idx := -1
	t2Idx := -1
	sawBelowCrest := false
	sawDryS2 := false
	for i := 0; i < n; i++ {
		if !valid[i].SensorValidS1 {
			continue
		}
		h1 := valid[i].WaterLevelS1Cm
		if h1 == 0 && valid[i].WaterLevelCm > 0 {
			h1 = valid[i].WaterLevelCm
		}
		if h1 < crestCm {
			sawBelowCrest = true
			// Reset S1->S2 onset tracking for the newest cycle
			t1Idx = -1
			t2Idx = -1
		} else if sawBelowCrest && t1Idx == -1 && h1 >= crestCm {
			t1Idx = i
		}
		if valid[i].SensorValidS2 {
			if valid[i].WaterLevelS2Cm < 1.5 {
				sawDryS2 = true
			} else if sawDryS2 && t1Idx != -1 && i > t1Idx && t2Idx == -1 && valid[i].WaterLevelS2Cm >= 2.0 {
				t2Idx = i
			}
		}
	}

	if t1Idx != -1 && t2Idx > t1Idx {
		dt := valid[t2Idx].Timestamp.Sub(valid[t1Idx].Timestamp).Seconds()
		if dt > 0 {
			tofVel := math.Min(300.0, distS1ToS2Cm/dt)
			return round2(tofVel), 0.92
		}
	}

	// Stage 2: Lagged level cross-correlation between S1 and S2
	s1 := make([]float64, 0, n)
	s2 := make([]float64, 0, n)
	activeCount := 0
	for i := 0; i < n; i++ {
		if valid[i].SensorValidS1 && valid[i].SensorValidS2 {
			h1 := valid[i].WaterLevelS1Cm
			if h1 == 0 && valid[i].WaterLevelCm > 0 {
				h1 = valid[i].WaterLevelCm
			}
			s1 = append(s1, h1)
			s2 = append(s2, valid[i].WaterLevelS2Cm)
			if valid[i].WaterLevelS2Cm > 0.5 {
				activeCount++
			}
		}
	}
	if activeCount < 3 || len(s1) < 6 {
		return 0, 0
	}

	maxLag := len(s1) / 2
	if maxLag > 12 {
		maxLag = 12
	}
	bestLag := 0
	bestCorr = 0

	for lag := 1; lag <= maxLag; lag++ {
		m := len(s1) - lag
		if m < 4 {
			continue
		}
		var mean1, mean2 float64
		for i := 0; i < m; i++ {
			mean1 += s1[i]
			mean2 += s2[i+lag]
		}
		mean1 /= float64(m)
		mean2 /= float64(m)

		var num, den1, den2 float64
		for i := 0; i < m; i++ {
			d1 := s1[i] - mean1
			d2 := s2[i+lag] - mean2
			num += d1 * d2
			den1 += d1 * d1
			den2 += d2 * d2
		}
		den := math.Sqrt(den1 * den2)
		if den < 1e-6 {
			continue
		}
		r := num / den
		if r > bestCorr {
			bestCorr = r
			bestLag = lag
		}
	}

	if bestLag > 0 && bestCorr >= 0.45 {
		dt := float64(bestLag) * stepSeconds
		celerityCmPerSec = math.Min(300.0, distS1ToS2Cm/dt)
		return round2(celerityCmPerSec), round2(bestCorr)
	}
	return 0, round2(bestCorr)
}

// enrichForecastWithSpatial adds 3-sensor hydrological spillover speed, wavefront arrival ETAs,
// and mass-bounded horizontal runout extent across S1 (Hulu) -> S2 (Pelimpah) -> S3 (Dataran Hilir).
func enrichForecastWithSpatial(
	fc *models.ForecastResponse,
	valid []models.SensorReading,
	cfg *models.TankConfig,
	stepSeconds float64,
	rateCmPerSec float64,
) {
	if fc == nil {
		return
	}
	norm := calculation.NormalizeTankConfig(cfg)
	depth := norm.DepthCm
	if depth <= 0 {
		depth = 100.0
	}
	crestCm := depth * (norm.SpillwayCrestPct / 100.0)
	totalReachCm := norm.DistanceS1ToS2Cm + norm.DistanceS2ToS3Cm

	var curS1, curS2, curS3 float64
	if len(valid) > 0 {
		last := valid[len(valid)-1]
		curS1 = last.WaterLevelCm
		if last.WaterLevelS1Cm > 0 {
			curS1 = last.WaterLevelS1Cm
		}
		curS2 = last.WaterLevelS2Cm
		curS3 = last.WaterLevelS3Cm
	}

	curExcess := math.Max(0, curS1-crestCm)
	spillActive := curExcess > 0 || curS2 >= 2.0

	// Determine peak predicted head & first crest crossing across LSTM horizon
	peakLevel := curS1
	spillETASec := -1.0
	spillETALabel := "Stabil di Bawah Tanggul"
	willSpill := curExcess > 0

	if curExcess > 0 {
		spillETASec = 0
		spillETALabel = "Sedang Meluap (0 dtk)"
	} else {
		prevLvl := curS1
		for _, pt := range fc.Points {
			if pt.PredictedLevelCm >= crestCm {
				willSpill = true
				frac := 1.0
				diff := pt.PredictedLevelCm - prevLvl
				if diff > 0 {
					frac = (crestCm - prevLvl) / diff
				}
				spillETASec = float64(pt.Step-1)*stepSeconds + frac*stepSeconds
				if spillETASec < 0 {
					spillETASec = float64(pt.OffsetSeconds)
				}
				spillETALabel = formatDurationIndo(spillETASec)
				break
			}
			prevLvl = pt.PredictedLevelCm
		}
		if !willSpill && rateCmPerSec > 0.025 {
			extrapSec := (crestCm - curS1) / rateCmPerSec
			if extrapSec <= 1800 {
				willSpill = true
				spillETASec = extrapSec
				spillETALabel = "~" + formatDurationIndo(extrapSec)
			}
		}
	}

	for _, pt := range fc.Points {
		if pt.PredictedLevelCm > peakLevel {
			peakLevel = pt.PredictedLevelCm
		}
	}
	predPeakExcess := math.Max(0, peakLevel-crestCm)

	// Measure empirical S1 -> S2 celerity from multi-sensor readings window
	obsVelCmPerSec, corr := EstimateObservedCelerity(valid, norm.DistanceS1ToS2Cm, stepSeconds, crestCm)

	// Area-derived upstream inflow Q_in (L/s)
	areaCm2 := norm.LengthCm * norm.WidthCm
	inflowLps := math.Max(0, rateCmPerSec*areaCm2/1000.0)

	// Evaluate Manning flat spillover hydraulics for effective head (live or predicted crest breach)
	evalHead := math.Max(curExcess, predPeakExcess)
	manningVelMps, sheetDepthCm, dischargeLps, _ := calculation.ComputeFlatSpilloverSpread(
		evalHead, inflowLps, float64(len(fc.Points))*stepSeconds, norm,
	)
	manningVelCmPerSec := manningVelMps * 100.0

	// Fuse theoretical Manning velocity with empirical celerity when multi-sensor flow is active
	effVelCmPerSec := manningVelCmPerSec
	if obsVelCmPerSec > 0 && spillActive {
		if effVelCmPerSec > 0 {
			effVelCmPerSec = 0.6*manningVelCmPerSec + 0.4*obsVelCmPerSec
		} else {
			effVelCmPerSec = obsVelCmPerSec
		}
	} else if effVelCmPerSec == 0 && obsVelCmPerSec > 0 && curS2 >= 1.5 {
		effVelCmPerSec = obsVelCmPerSec
	}

	// Step-by-step spatial trajectory over horizon (S2, S3 predicted depths & runout progress)
	var cumulRunoutCm, maxRunoutCm float64
	if spillETASec >= 0 && spillETASec == 0 && curS2 > 2.0 {
		// Already active across spillway -> estimate initial flood front position
		if curS3 >= 1.5 {
			cumulRunoutCm = norm.DistanceS1ToS2Cm + norm.DistanceS2ToS3Cm*calculation.ClampFloat(curS3/15.0, 0.25, 1.0)
		} else {
			cumulRunoutCm = norm.DistanceS1ToS2Cm * calculation.ClampFloat(curS2/15.0, 0.25, 1.0)
		}
		maxRunoutCm = cumulRunoutCm
	}

	horizonTotalSec := float64(len(fc.Points)) * stepSeconds
	activeDurationSec := 0.0
	if willSpill && spillETASec >= 0 {
		activeDurationSec = math.Max(0, horizonTotalSec-spillETASec)
	}
	// Compute bounded equilibrium runout distance
	_, _, _, boundedRunoutM := calculation.ComputeFlatSpilloverSpread(
		math.Max(evalHead, 0), inflowLps, activeDurationSec, norm,
	)
	maxBoundedCm := boundedRunoutM * 100.0
	if obsVelCmPerSec > 0 && activeDurationSec > 0 && evalHead == 0 && curS2 >= 1.5 {
		// Recession propagation tail if water is still flowing past weir while S1 fell below crest
		maxBoundedCm = effVelCmPerSec * activeDurationSec
	}
	if effVelCmPerSec > 0 && obsVelCmPerSec > 0 && activeDurationSec > 0 {
		blendedMax := math.Min(maxBoundedCm*1.25, effVelCmPerSec*activeDurationSec)
		if blendedMax > maxBoundedCm {
			maxBoundedCm = blendedMax
		}
	}
	if maxBoundedCm > maxRunoutCm {
		maxRunoutCm = maxBoundedCm
	}

	// Simulate spatial points along ForecastPoint slice
	predS2 := curS2
	predS3 := curS3
	for idx := range fc.Points {
		pt := &fc.Points[idx]
		ptTimeSec := float64(pt.OffsetSeconds)
		stepHead := math.Max(0, pt.PredictedLevelCm-crestCm)
		stepV, _, _, _ := calculation.ComputeFlatSpilloverSpread(stepHead, inflowLps, stepSeconds, norm)
		stepVelCm := stepV * 100.0
		if obsVelCmPerSec > 0 && spillActive && stepHead > 0 {
			stepVelCm = 0.6*stepVelCm + 0.4*obsVelCmPerSec
		}

		// Accumulate front reach if overflowing at this future step
		if stepHead > 0 || (spillETASec >= 0 && ptTimeSec >= spillETASec && stepVelCm > 0) {
			cumulRunoutCm += stepVelCm * stepSeconds
			if maxBoundedCm > 0 && cumulRunoutCm > maxBoundedCm {
				cumulRunoutCm = maxBoundedCm
			}
		} else {
			// Gradual recession drag
			cumulRunoutCm *= 0.985
		}

		// Predict S2 (Pelimpah) response when front reaches L12
		targetS2 := 0.0
		if stepHead > 0 {
			targetS2 = calculation.ClampFloat(stepHead*1.15, 0, depth*0.6)
		} else if curS2 > 0 {
			targetS2 = curS2 * math.Exp(-ptTimeSec/25.0)
		}
		if cumulRunoutCm >= norm.DistanceS1ToS2Cm*0.4 || stepHead > 0 || curS2 > 1.0 {
			predS2 = predS2 + (targetS2-predS2)*0.32
		}

		// Predict S3 (Dataran Hilir) response when front propagates beyond S2 toward L12+L23
		targetS3 := 0.0
		if cumulRunoutCm >= norm.DistanceS1ToS2Cm+norm.DistanceS2ToS3Cm*0.35 && predS2 > 2.0 {
			reachRatio := calculation.ClampFloat((cumulRunoutCm-norm.DistanceS1ToS2Cm)/math.Max(norm.DistanceS2ToS3Cm, 1), 0, 1)
			targetS3 = predS2 * 0.65 * reachRatio
		} else if curS3 > 0 {
			targetS3 = curS3 * math.Exp(-ptTimeSec/30.0)
		}
		predS3 = predS3 + (targetS3-predS3)*0.24

		pt.PredictedS2Cm = round2(predS2)
		pt.PredictedS3Cm = round2(predS3)
		pt.PredictedRunoutCm = round2(cumulRunoutCm)
		if cumulRunoutCm > maxRunoutCm {
			maxRunoutCm = cumulRunoutCm
		}
	}

	// Arrival ETAs for S2 and S3 zones
	etaS2Sec := -1.0
	etaS3Sec := -1.0
	etaS2Label := "Belum Meluap"
	etaS3Label := "Aman / Belum Terdampak"

	if curS2 >= 2.5 {
		etaS2Sec = 0
		etaS2Label = "Air Tiba di Pelimpah (S2)"
	} else if effVelCmPerSec > 0 && willSpill && spillETASec >= 0 {
		etaS2Sec = spillETASec + norm.DistanceS1ToS2Cm/effVelCmPerSec
		etaS2Label = formatDurationIndo(etaS2Sec)
	}

	if curS3 >= 2.0 {
		etaS3Sec = 0
		etaS3Label = "Genangan di Dataran Hilir (S3)"
	} else if effVelCmPerSec > 0 && willSpill && spillETASec >= 0 && maxRunoutCm >= totalReachCm*0.75 {
		etaS3Sec = spillETASec + totalReachCm/effVelCmPerSec
		etaS3Label = formatDurationIndo(etaS3Sec)
	} else if effVelCmPerSec > 0 && willSpill {
		etaS3Label = "Tertahan Sebelum Hilir"
	}

	reachStatus := "TERKENDALI DI HULU (S1)"
	switch {
	case curS3 >= 3.0 || (maxRunoutCm >= totalReachCm*0.85 && willSpill && spillActive):
		reachStatus = "MELUAS KE DATARAN HILIR (S3)"
	case curS2 >= 2.5 || spillActive:
		reachStatus = "MELIMPAS DI PELIMPAH (S2)"
	case willSpill:
		reachStatus = "SIAGA POTENSI LIMPASSAN"
	}

	estRunoutCm := round2(maxRunoutCm)
	// Do not claim runaway distance below spillover threshold unless actively wetted
	if !willSpill && !spillActive {
		estRunoutCm = 0
		effVelCmPerSec = 0
	}

	fc.Spatial = &models.SpatialForecast{
		CrestHeightCm:             round2(crestCm),
		CurrentExcessHeadCm:       round2(curExcess),
		PredictedPeakHeadCm:       round2(predPeakExcess),
		WaveVelocityCmPerSec:      round2(effVelCmPerSec),
		WaveVelocityMPerSec:       math.Round((effVelCmPerSec/100.0)*1000) / 1000,
		ObservedCelerityCmPerSec:  round2(obsVelCmPerSec),
		CelerityCorrelation:       round2(corr),
		EstimatedRunoutCm:         estRunoutCm,
		EstimatedRunoutMeters:     round2(estRunoutCm / 100.0),
		MaxHorizonRunoutCm:        round2(maxRunoutCm),
		TotalReachCm:              round2(totalReachCm),
		SpilloverFlowLitersPerSec: round2(dischargeLps),
		SheetDepthCm:              round2(sheetDepthCm),
		SpilloverActive:           spillActive,
		SpilloverWillOccur:        willSpill,
		SpilloverETASeconds:       round2(spillETASec),
		SpilloverETALabel:         spillETALabel,
		ETAS1ToS2Seconds:          round2(etaS2Sec),
		ETAS2ToS3Seconds:          round2(etaS3Sec),
		ETAS2Label:                etaS2Label,
		ETAS3Label:                etaS3Label,
		ZoneReachStatus:           strings.TrimSpace(reachStatus),
		CurrentS2LevelCm:          round2(curS2),
		CurrentS3LevelCm:          round2(curS3),
	}
}
