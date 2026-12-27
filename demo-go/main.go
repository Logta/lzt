package main

import (
	"bytes"
	"cmp"
	"html/template"
	"log"
	"net/http"
	"os"
	"time"
)

func main() {
	server := newServer(os.Getenv("ADDR"))
	log.Printf("Server starting on http://%s", server.Addr)
	log.Fatal(server.ListenAndServe())
}

// newServer は、addr を省くと、このマシンからだけ開けるようにする。
func newServer(addr string) *http.Server {
	mux := http.NewServeMux()
	mux.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("static"))))
	mux.HandleFunc("/", indexHandler)

	return &http.Server{
		Addr:    cmp.Or(addr, "127.0.0.1:8080"),
		Handler: mux,
		// 既定では無制限なので、遅い接続に占有される
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       time.Minute,
	}
}

func indexHandler(w http.ResponseWriter, r *http.Request) {
	data := struct {
		Title   string
		Message string
	}{
		Title:   "LZT UI - Golang Demo",
		Message: "Golang + Web Components Demo",
	}

	tmpl, err := template.ParseFiles("templates/index.html")
	if err != nil {
		serverError(w, err)
		return
	}

	// 途中で失敗したときに、書きかけのページを返さない
	var page bytes.Buffer
	if err := tmpl.Execute(&page, data); err != nil {
		serverError(w, err)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	if _, err := page.WriteTo(w); err != nil {
		log.Print(err)
	}
}

// serverError は、詳細をログだけに残す。
func serverError(w http.ResponseWriter, err error) {
	log.Print(err)
	http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
}
