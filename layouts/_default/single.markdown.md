{{- /* Markdown copy of a page, served at <page>/index.md for agents and other tools. */ -}}
# {{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}
{{ with .Description }}
> {{ . | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}
{{ end }}
- URL: {{ .Permalink }}
{{- if not .Params.hideAuthor }}
{{- $author := .Params.author | default site.Params.author }}
- Author: {{ if reflect.IsSlice $author }}{{ delimit $author ", " }}{{ else }}{{ $author }}{{ end }}
{{- end }}
{{- if and .IsPage (not .Date.IsZero) }}
- Published: {{ .Date.Format "2006-01-02" }}
{{- end }}
{{- with .Params.tags }}
- Tags: {{ delimit . ", " }}
{{- end }}
{{- if not (in (slice "videos" "publications") .Section) }}
- License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)
{{- end }}

{{ .RenderShortcodes | strings.TrimSpace }}
