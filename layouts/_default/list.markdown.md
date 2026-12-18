{{- /* Markdown copy of a section page, served at <section>/index.md. */ -}}
# {{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}
{{ with .Description }}
> {{ . | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}
{{ end }}
- URL: {{ .Permalink }}
- Index of all pages: {{ "llms.txt" | absURL }}
{{ with .RenderShortcodes | strings.TrimSpace }}
{{ . }}
{{ end }}
## Pages
{{ range .Pages }}
- [{{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}]({{ with .OutputFormats.Get "markdown" }}{{ .Permalink }}{{ else }}{{ .Permalink }}{{ end }}){{ if not .Date.IsZero }} ({{ .Date.Format "2006-01-02" }}){{ end }}{{ with .Description }}: {{ . | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}{{ end }}
{{- end }}
