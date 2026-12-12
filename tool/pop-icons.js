/* MyPopPro icon pack (Jesse, 11 Dec 2026): the 14 primary SVGs from MyPopPro-Icon-Pack.zip / icons.json, drawn inline so
   they inherit currentColor. One registry for the sidebar, the breadcrumb, the Link button and the dashboard cards -
   the same shape everywhere. viewBox 0 0 24 24, no fill, stroke 1.75, round caps and joins, as supplied. The three
   -alt icons in the pack are for review only and are not included. */
window.POP_ICONS={
"home": "<path d=\"m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z\"/>",
"clients": "<circle cx=\"9\" cy=\"7.5\" r=\"3\"/><path d=\"M3 21v-2a6 6 0 0 1 12 0v2M16 4.7a3 3 0 0 1 0 5.6M18 14a5 5 0 0 1 3 4.6V21\"/>",
"carrier-hub": "<path d=\"m3 8 9-5 9 5H3ZM4 21h16M5 18h14M6 11v7M10 11v7M14 11v7M18 11v7\"/>",
"ask-poppy": "<path d=\"M20.5 12.5v3a3 3 0 0 1-3 3H9l-5.5 3v-5a3 3 0 0 1-1-2.2V7.5a3 3 0 0 1 3-3H12\"/><path d=\"m18 2 1.2 3.8L23 7l-3.8 1.2L18 12l-1.2-3.8L13 7l3.8-1.2Z\"/><path d=\"M7 11h3M7 14.5h7\"/>",
"search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 5 5\"/>",
"my-info": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><circle cx=\"8.5\" cy=\"10\" r=\"2\"/><path d=\"M5.5 16a3 3 0 0 1 6 0M14 9h4M14 13h4M14 16h2\"/>",
"agent-tools": "<path d=\"M3 9h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM8 9V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3M3 14h6M15 14h6M9 12.5h6v3H9Z\"/>",
"mypop-ai": "<path d=\"m10 3 2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2ZM20 2v4M18 4h4M21 17v4M19 19h4\"/>",
"how-to": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m10 8 6 4-6 4V8Z\"/>",
"meeting-invite": "<path d=\"M20 11V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5M7 2v4M16 2v4M3 9h17\"/><path d=\"m14 16 2-2a3 3 0 0 1 4.2 4.2l-1 1M17 17l-2 2a3 3 0 0 1-4.2-4.2l1-1\"/>",
"whats-new": "<path d=\"M4 10h4l11-5v14L8 14H4a2 2 0 0 1-2-2 2 2 0 0 1 2-2ZM8 14l1 7H5l-1-7M22 9v6\"/>",
"suggestions": "<path d=\"M8 17v-1.5a6 6 0 1 1 8 0V17M8 18h8M9 21h6M12 1v1M3 4l1 1M21 4l-1 1\"/>",
"setup-connections": "<path d=\"M4 3v4M4 11v10M12 3v10M12 17v4M20 3v4M20 11v10\"/><circle cx=\"4\" cy=\"9\" r=\"2\"/><circle cx=\"12\" cy=\"15\" r=\"2\"/><circle cx=\"20\" cy=\"9\" r=\"2\"/>",
"collapse-nav": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M9 3v18m7-12-3 3 3 3\"/>",
"link": "<path d=\"m10 8 2-2a4 4 0 0 1 6 6l-2 2M14 16l-2 2a4 4 0 0 1-6-6l2-2M8 16l8-8\"/>"
};
window.popIcon=function(name,cls){ var p=window.POP_ICONS[name]; if(!p) return '';
  return '<svg class="pop-icon'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+p+'</svg>'; };
