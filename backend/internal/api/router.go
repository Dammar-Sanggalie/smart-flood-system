// Package api — router wires HTTP routes to handlers with LAN-friendly CORS middleware.
package api

import (
	"net/http"
	"net/url"
	"strings"

	"smartflood/backend/internal/config"
	"smartflood/backend/internal/service"
)

// NewRouter builds and returns the root http.Handler with all routes registered.
func NewRouter(svc *service.Service, cfg *config.Config) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", HealthHandler(svc))
	mux.HandleFunc("/api/status", StatusHandler(svc))
	mux.HandleFunc("/api/network-info", NetworkInfoHandler(svc))
	mux.HandleFunc("/api/mode", ModeHandler(svc))
	mux.HandleFunc("/api/readings/latest", LatestReadingHandler(svc))
	mux.HandleFunc("/api/readings/history", HistoryHandler(svc))
	mux.HandleFunc("/api/readings", readingsRouter(svc))
	mux.HandleFunc("/api/config", configRouter(svc))
	mux.HandleFunc("/api/forecast", ForecastHandler(svc))
	mux.HandleFunc("/api/sitrep", SitrepHandler(svc))
	mux.HandleFunc("/api/chat", ChatHandler(svc))
	mux.HandleFunc("/api/events", SSEHandler(svc))

	return corsMiddleware(cfg.FrontendURL)(mux)
}

func configRouter(svc *service.Service) http.HandlerFunc {
	getHandler := GetConfigHandler(svc)
	putHandler := UpdateConfigHandler(svc)

	return func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			getHandler(w, r)
		case http.MethodPut:
			putHandler(w, r)
		default:
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		}
	}
}

func readingsRouter(svc *service.Service) http.HandlerFunc {
	getHandler := HistoryHandler(svc)
	postHandler := IngestReadingHandler(svc)

	return func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			getHandler(w, r)
		case http.MethodPost:
			postHandler(w, r)
		default:
			http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		}
	}
}

func isAllowedOrigin(origin, configured string) bool {
	if origin == "" {
		return false
	}
	if origin == configured {
		return true
	}
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	host := u.Hostname()
	return host == "localhost" ||
		host == "127.0.0.1" ||
		strings.HasPrefix(host, "192.168.") ||
		strings.HasPrefix(host, "10.") ||
		strings.HasPrefix(host, "172.")
}

func corsMiddleware(allowedOrigin string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := r.Header.Get("Origin")
			if isAllowedOrigin(origin, allowedOrigin) {
				w.Header().Set("Access-Control-Allow-Origin", origin)
			} else if origin == "" || allowedOrigin == "*" {
				w.Header().Set("Access-Control-Allow-Origin", "*")
			} else {
				w.Header().Set("Access-Control-Allow-Origin", allowedOrigin)
			}
			w.Header().Add("Vary", "Origin")
			w.Header().Set("Access-Control-Allow-Methods", "GET, PUT, POST, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Cache-Control")
			w.Header().Set("Access-Control-Allow-Credentials", "true")

			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
