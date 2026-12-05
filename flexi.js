(function () {
  "use strict";
  var button = document.getElementById("load-flexi-builder");
  var frame = document.querySelector("iframe[data-flexi-src]");
  if (!button || !frame) return;
  button.addEventListener("click", function () {
    frame.hidden = false;
    frame.src = frame.getAttribute("data-flexi-src");
    button.closest(".flexi-intro").hidden = true;
    frame.focus();
  }, { once: true });
})();
