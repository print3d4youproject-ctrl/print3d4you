(function () {
  "use strict";
  var button = document.getElementById("load-request-form");
  var frame = document.querySelector("iframe[data-tally-src]");
  if (!button || !frame) return;
  button.addEventListener("click", function () {
    frame.hidden = false;
    frame.src = frame.getAttribute("data-tally-src");
    button.closest(".external-form-intro").hidden = true;
    var script = document.createElement("script");
    script.async = true; script.src = "https://tally.so/widgets/embed.js";
    script.referrerPolicy = "no-referrer";
    document.head.appendChild(script);
  }, { once: true });
})();
