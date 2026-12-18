{{- /* Markdown version of the home page, served at /index.md. */ -}}
# {{ site.Params.author }} ({{ site.Params.title }})

> Personal blog of {{ site.Params.author }}: observability, OpenTelemetry, open source and agent telemetry.

{{ site.Params.homeInfoParams.Content | replaceRE `\]\(/` (printf "](%s" site.Home.Permalink) }}

- URL: {{ site.Home.Permalink }}
- Full index for agents: {{ "llms.txt" | absURL }}
- RSS feed: {{ "index.xml" | absURL }}
- Sitemap: {{ "sitemap.xml" | absURL }}

Every page on this site has a Markdown copy: append `index.md` to its URL.

## Sections
{{ range site.Sections }}
- [{{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}]({{ (.OutputFormats.Get "markdown").Permalink }}){{ with .Description }}: {{ . | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}{{ end }}
{{- end }}
{{- range slice "/about" "/contact" "/privacy" }}
{{- with site.GetPage . }}
- [{{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}]({{ (.OutputFormats.Get "markdown").Permalink }})
{{- end }}
{{- end }}

## Latest blog posts
{{ range first 10 (where site.RegularPages "Section" "blog") }}
- [{{ .Title | plainify | htmlUnescape | replaceRE `\s+` " " | strings.TrimSpace }}]({{ (.OutputFormats.Get "markdown").Permalink }}) ({{ .Date.Format "2006-01-02" }})
{{- end }}
