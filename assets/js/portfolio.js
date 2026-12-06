(() => {
  const languagePreference = 'preferredLanguage';
  const analyticsPreference = 'portfolioAnalytics';
  const languageSelect = document.getElementById('language');
  const filterGroup = document.getElementById('exercise-filters');
  const filterButtons = filterGroup.querySelectorAll('button[data-filter]');
  const exercises = document.querySelectorAll('#exercise-list > li');
  const exerciseCount = document.getElementById('exercise-count');

  let language = document.documentElement.lang;
  let visibleExerciseCount = exercises.length;

  // Cache the German fallback once so it survives repeated language switches.
  const translationBindings = [
    ['data-i18n', null],
    ['data-i18n-aria-label', 'aria-label'],
    ['data-i18n-content', 'content'],
  ].flatMap(([attribute, target]) => {
    return [...document.querySelectorAll('[' + attribute + ']')].map(element => ({
      element,
      target,
      key: element.getAttribute(attribute),
      fallback: target ? element.getAttribute(target) : element.textContent,
    }));
  });

  function readPreference(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The preference still applies while the page is open.
    }
  }

  function updateExerciseCount() {
    const number = new Intl.NumberFormat(language).format(visibleExerciseCount);
    exerciseCount.textContent = portfolioLocales[language].formatExerciseCount(number, visibleExerciseCount);
  }

  function translatePage(preferredLanguage) {
    language = Object.hasOwn(portfolioLocales, preferredLanguage) ? preferredLanguage : 'de';
    const { direction, copy } = portfolioLocales[language];

    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    languageSelect.value = language;

    for (const { element, key, target, fallback } of translationBindings) {
      const value = copy?.[key] ?? fallback;
      if (target) {
        element.setAttribute(target, value);
      } else {
        element.textContent = value;
      }
    }

    updateExerciseCount();
  }

  function filterExercises(filter) {
    visibleExerciseCount = 0;
    for (const exercise of exercises) {
      const { course, topic } = exercise.dataset;
      const matches = filter === 'all' || filter === course || filter === topic;
      exercise.hidden = !matches;
      if (matches) visibleExerciseCount += 1;
    }

    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    }

    updateExerciseCount();
  }

  function whenImageLoads(image, show) {
    if (image.complete) {
      if (image.naturalWidth > 0) show();
    } else {
      image.addEventListener('load', show, { once: true });
    }
  }

  function initializeCertificateImages() {
    for (const image of document.querySelectorAll('[data-certificate-image]')) {
      whenImageLoads(image, () => image.parentElement.classList.add('has-image'));
    }

    for (const image of document.querySelectorAll('[data-qr-image]')) {
      whenImageLoads(image, () => { image.parentElement.hidden = false; });
    }
  }

  function initializeAnalytics() {
    const settings = document.getElementById('analytics-settings');
    const dialog = document.getElementById('analytics-consent');
    const allow = document.getElementById('allow-analytics');
    const deny = document.getElementById('deny-analytics');
    const measurementId = 'G-X94VMB4M8R';
    let scriptRequested = false;

    function applyConsent(allowed) {
      window['ga-disable-' + measurementId] = !allowed;
      if (!allowed || scriptRequested) return;

      scriptRequested = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', measurementId);

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
      document.head.append(script);
    }

    function chooseConsent(preference) {
      savePreference(analyticsPreference, preference);
      applyConsent(preference === 'allowed');
      dialog.close();
    }

    allow.addEventListener('click', () => chooseConsent('allowed'));
    deny.addEventListener('click', () => chooseConsent('denied'));
    settings.addEventListener('click', () => dialog.showModal());
    settings.hidden = false;

    const preference = readPreference(analyticsPreference);
    applyConsent(preference === 'allowed');
    if (preference !== 'allowed' && preference !== 'denied') dialog.showModal();
  }

  translatePage(readPreference(languagePreference));

  languageSelect.addEventListener('change', () => {
    translatePage(languageSelect.value);
    savePreference(languagePreference, language);
  });
  document.getElementById('language-controls').hidden = false;

  for (const button of filterButtons) {
    button.addEventListener('click', () => filterExercises(button.dataset.filter));
  }
  filterGroup.hidden = false;

  initializeCertificateImages();
  initializeAnalytics();
})();
