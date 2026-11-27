package calculation

import (
	"math"
	"testing"
)

func TestBroadCrestedWeirZeroAndPositive(t *testing.T) {
	if q := BroadCrestedWeirUnitDischarge(0); q != 0 {
		t.Fatalf("expected zero discharge at 0 head, got %v", q)
	}
	if q := BroadCrestedWeirUnitDischarge(-3); q != 0 {
		t.Fatalf("expected zero discharge at negative head, got %v", q)
	}
	q := BroadCrestedWeirUnitDischarge(5.0)
	// q = 1.705 * (0.05)^1.5 ≈ 0.01906 m^2/s
	if math.Abs(q-0.01906) > 0.001 {
		t.Fatalf("unexpected weir discharge for 5cm head: got %v, want ~0.01906", q)
	}
}

func TestManningSheetVelocityAndRunout(t *testing.T) {
	cfg := defaultConfig()
	v, yCm, qLps, runoutM := ComputeFlatSpilloverSpread(5.0, 0.2, 10.0, *cfg)
	if v <= 0.1 || v > 2.0 {
		t.Fatalf("expected physically plausible overland velocity (0.1..2.0 m/s), got %v", v)
	}
	if yCm <= 1.0 || yCm > 10.0 {
		t.Fatalf("expected sheet depth ~4.3 cm, got %v", yCm)
	}
	if qLps <= 0 {
		t.Fatalf("expected positive discharge L/s, got %v", qLps)
	}
	if runoutM <= 0 || runoutM > v*10.0+0.001 {
		t.Fatalf("expected mass-bounded runout distance >0 and <= v*t, got %v", runoutM)
	}
}

func TestNormalizeTankConfigDefaults(t *testing.T) {
	norm := NormalizeTankConfig(defaultConfig())
	if norm.DistanceS1ToS2Cm != DefaultDistS1ToS2Cm {
		t.Errorf("expected default S1->S2 %v, got %v", DefaultDistS1ToS2Cm, norm.DistanceS1ToS2Cm)
	}
	if norm.DistanceS2ToS3Cm != DefaultDistS2ToS3Cm {
		t.Errorf("expected default S2->S3 %v, got %v", DefaultDistS2ToS3Cm, norm.DistanceS2ToS3Cm)
	}
	if norm.SpillwayCrestPct != DefaultSpillwayPct {
		t.Errorf("expected default spillway crest %v, got %v", DefaultSpillwayPct, norm.SpillwayCrestPct)
	}
	if norm.ManningN != DefaultManningN {
		t.Errorf("expected default Manning n %v, got %v", DefaultManningN, norm.ManningN)
	}
}
