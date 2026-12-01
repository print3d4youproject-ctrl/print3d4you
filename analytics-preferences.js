/* Applied synchronously before the Google tag on every tracked page. */
(function () {
  "use strict";
  var key = "p4m_analytics_excluded";
  var measurementId = "G-C6DGYZ65X0";
  var excluded = false;
  try {
    excluded = window.localStorage.getItem(key) === "1";
  } catch (error) {
    /* No persistent exclusion can be claimed when storage is unavailable. */
  }
  window["ga-disable-" + measurementId] = excluded;
  window.P4MAnalyticsPreferences = {
    isExcluded: function () { return excluded; },
    setExcluded: function (value) {
      try {
        if (value) window.localStorage.setItem(key, "1");
        else window.localStorage.removeItem(key);
        excluded = !!value;
        window["ga-disable-" + measurementId] = excluded;
        return true;
      } catch (error) {
        return false;
      }
    }
  };
})();
