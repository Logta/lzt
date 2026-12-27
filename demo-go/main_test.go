package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func get(t *testing.T, path string) *httptest.ResponseRecorder {
	t.Helper()
	w := httptest.NewRecorder()
	newServer("").Handler.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
	return w
}

func TestServesTheDemo(t *testing.T) {
	if w := get(t, "/"); w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "</html>") {
		t.Fatalf("got %d: %s", w.Code, w.Body)
	}
}

func TestHidesTheDetailsOfErrors(t *testing.T) {
	t.Chdir(t.TempDir()) // has no templates
	w := get(t, "/")
	if w.Code != http.StatusInternalServerError || strings.Contains(w.Body.String(), "index.html") {
		t.Fatalf("got %d: %s", w.Code, w.Body)
	}
}

func TestOnlyListensOnThisMachineByDefault(t *testing.T) {
	if addr := newServer("").Addr; addr != "127.0.0.1:8080" {
		t.Fatalf("got %s", addr)
	}
	if addr := newServer("0.0.0.0:8080").Addr; addr != "0.0.0.0:8080" {
		t.Fatalf("got %s", addr)
	}
}

func TestLimitsSlowConnections(t *testing.T) {
	if s := newServer(""); s.ReadHeaderTimeout == 0 || s.ReadTimeout == 0 || s.WriteTimeout == 0 || s.IdleTimeout == 0 {
		t.Fatal("a timeout is missing")
	}
}
