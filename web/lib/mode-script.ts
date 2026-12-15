// Shared by the layout (server) and the mode hook (client).
export const MODE_KEY = "imprest-mode";

/** Runs before first paint: picks the saved mode, or the system's. */
export const MODE_SCRIPT = `(function(){try{var m=localStorage.getItem("${MODE_KEY}");if(m!=="night"&&m!=="day"){m=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"night":"day"}document.documentElement.setAttribute("data-mode",m)}catch(e){document.documentElement.setAttribute("data-mode","day")}})();`;

