(function () {
  try {
    var key = 'shubh_utsav_theme';
    var stored = window.localStorage.getItem(key);
    var pref =
      stored === 'light' || stored === 'dark' || stored === 'system'
        ? stored
        : 'system';
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  } catch (e) {
    // Fallback safely to light mode on storage/DOM errors
  }
})();
