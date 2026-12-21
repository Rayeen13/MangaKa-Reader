module.exports={
  content:["./source/index.template.html","./source/app.js","./source/workspace.js","./source/online.js","./source/collections.js"],
  theme:{extend:{
    colors:{canvas:"rgb(var(--canvas) / <alpha-value>)",surface:"rgb(var(--surface) / <alpha-value>)",raised:"rgb(var(--raised) / <alpha-value>)",stroke:"rgb(var(--stroke) / <alpha-value>)",ink:"rgb(var(--ink) / <alpha-value>)",muted:"rgb(var(--muted) / <alpha-value>)",accent:"rgb(var(--accent) / <alpha-value>)","accent-ink":"rgb(var(--accent-ink) / <alpha-value>)"},
    boxShadow:{soft:"0 16px 48px #0002"},
    fontFamily:{sans:["Inter","ui-sans-serif","system-ui","sans-serif"]}
  }},
  plugins:[]
}
