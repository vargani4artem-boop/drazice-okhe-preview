/**
 * Drazice OKHE ONE/E (Bogemia) — Interactive UI, Swipe Gallery, Model Tabs,
 * Collapsible Mobile Specs, Multi-Factor 6-Step Quiz, Modals & Verified Lead Delivery
 */
(function () {
  'use strict';

  const GATEWAY_URL = './send-lead.php';
  const MAKE_WEBHOOK_URL = ''; // Вставити окремий Make webhook для Drazice при перенесенні на бойовий домен
  const SITE_KEY = 'bogemia_drazice_okhe_one_e';

  /* 0. Ad Attribution (UTM / gclid / fbclid) & Phone Click Analytics */
  const TRACKED_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid', 'ttclid'];

  function captureUtmParams() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const existingRaw = sessionStorage.getItem('bogemia_utm');
      const stored = existingRaw ? JSON.parse(existingRaw) : {};
      let updated = false;
      TRACKED_PARAMS.forEach(function (k) {
        const v = sp.get(k);
        if (v) {
          stored[k] = v;
          updated = true;
        }
      });
      if (!stored.landing_page) {
        stored.landing_page = window.location.pathname + window.location.search;
        updated = true;
      }
      if (!stored.referrer && document.referrer) {
        stored.referrer = document.referrer;
        updated = true;
      }
      if (updated) {
        sessionStorage.setItem('bogemia_utm', JSON.stringify(stored));
      }
    } catch (_) {}
  }

  function getStoredUtm() {
    try {
      const raw = sessionStorage.getItem('bogemia_utm');
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  captureUtmParams();

  document.querySelectorAll('a[href^="tel:"]').forEach(function (telLink) {
    telLink.addEventListener('click', function () {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'click_phone',
        phone_number: telLink.getAttribute('href')
      });
    });
  });

  /* 1. Mobile Burger Menu */
  const burgerBtn = document.querySelector('.burger-btn');
  const mobileNav = document.querySelector('.mobile-nav');
  if (burgerBtn && mobileNav) {
    burgerBtn.addEventListener('click', function () {
      const isOpen = mobileNav.classList.toggle('open');
      burgerBtn.setAttribute('aria-expanded', String(isOpen));
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 2. Interactive Product Gallery + Mobile Touch Swipe + Lightbox */
  const mainImgWrap = document.querySelector('.product-main-image');
  const mainImg = document.querySelector('.product-main-image img');
  const mainLink = document.querySelector('.product-main-image a.lightbox');
  const thumbs = Array.from(document.querySelectorAll('.gallery-thumb'));
  const dots = Array.from(document.querySelectorAll('.gallery-dot'));
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  let activeSlideIdx = 0;

  function setGallerySlide(idx) {
    if (!thumbs.length) return;
    activeSlideIdx = (idx + thumbs.length) % thumbs.length;
    const thumb = thumbs[activeSlideIdx];
    const fullSrc = thumb.getAttribute('data-full');
    const altText = thumb.getAttribute('data-alt') || '';
    if (mainImg && fullSrc) {
      mainImg.src = fullSrc;
      mainImg.alt = altText;
    }
    if (mainLink && fullSrc) {
      mainLink.href = fullSrc;
    }
    thumbs.forEach(function (t, i) { t.classList.toggle('active', i === activeSlideIdx); });
    dots.forEach(function (d, i) { d.classList.toggle('active', i === activeSlideIdx); });
  }

  thumbs.forEach(function (thumb, idx) {
    thumb.addEventListener('click', function (e) {
      e.preventDefault();
      setGallerySlide(idx);
    });
  });

  dots.forEach(function (dot, idx) {
    dot.addEventListener('click', function () {
      setGallerySlide(idx);
    });
  });

  if (mainImgWrap && thumbs.length > 1) {
    let touchStartX = 0;
    let swiped = false;
    mainImgWrap.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        swiped = false;
      }
    }, { passive: true });
    mainImgWrap.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        swiped = true;
        setGallerySlide(dx < 0 ? activeSlideIdx + 1 : activeSlideIdx - 1);
      }
    }, { passive: true });
    if (mainLink) {
      mainLink.addEventListener('click', function (e) {
        if (swiped) {
          e.preventDefault();
          swiped = false;
        }
      });
    }
  }

  if (mainLink && lightboxModal && lightboxImg) {
    mainLink.addEventListener('click', function (e) {
      e.preventDefault();
      lightboxImg.src = mainLink.getAttribute('href');
      lightboxImg.alt = mainImg ? mainImg.alt : 'Drazice OKHE ONE/E';
      if (lightboxCaption && mainImg) {
        lightboxCaption.textContent = mainImg.alt;
      }
      lightboxModal.classList.add('show');
    });
  }

  /* 2b. Mobile Model Switcher (50 / 80 / 100 L) & Mobile Collapsible Specs */
  const modelTabBtns = document.querySelectorAll('.model-tab-btn');
  const modelCards = document.querySelectorAll('#models .product-card');
  modelTabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-target-model');
      modelTabBtns.forEach(function (b) {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      modelCards.forEach(function (card) {
        card.classList.toggle('mobile-active', card.getAttribute('data-product-id') === targetId);
      });
    });
  });

  const specsDetails = document.getElementById('allSpecsDetails');
  if (specsDetails && window.matchMedia && window.matchMedia('(max-width: 640px)').matches) {
    specsDetails.removeAttribute('open');
  }

  /* 3. Scoped Math Anti-Spam Captcha (zero duplicate IDs) */
  function initCaptcha(form) {
    const block = form.querySelector('.math-captcha');
    if (!block) return;
    const a = Math.floor(Math.random() * 8) + 1;
    const b = Math.floor(Math.random() * 8) + 1;
    form.dataset.captchaSum = String(a + b);
    const n1El = block.querySelector('.captcha-n1');
    const n2El = block.querySelector('.captcha-n2');
    const qEl = block.querySelector('.captcha-question');
    const inEl = block.querySelector('.captcha-ans, .captcha-input');
    if (n1El && n2El) {
      n1El.textContent = String(a);
      n2El.textContent = String(b);
    } else if (qEl) {
      qEl.innerHTML = 'Захист від спаму: скільки буде <span class="captcha-n1">' + a + '</span> + <span class="captcha-n2">' + b + '</span> ?';
    }
    if (inEl) {
      inEl.value = '';
    }
  }

  document.querySelectorAll('form.lead-form').forEach(initCaptcha);

  /* 4. Universal Modal Behavioral Contract (Strict Bogemia Standard) */
  const universalModal = document.getElementById('universalModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalProductBlock = document.getElementById('modalProductBlock');
  const modalHiddenSubject = document.getElementById('modalHiddenSubject');
  const modalHiddenDetails = document.getElementById('modalHiddenDetails');
  const modalSubmitBtn = document.getElementById('modalSubmitBtn');
  const modalForm = document.getElementById('modalLeadForm');

  function openOrderModal(productName, extraDetails) {
    if (!universalModal) return;
    modalTitle.textContent = 'Замовлення товару: ' + productName;
    if (modalProductBlock) modalProductBlock.style.display = 'block';
    if (modalHiddenSubject) modalHiddenSubject.value = 'Замовлення товару: ' + productName;
    if (modalHiddenDetails) modalHiddenDetails.value = extraDetails || '';
    if (modalSubmitBtn) modalSubmitBtn.textContent = 'Замовити';
    if (modalForm) {
      const err = modalForm.querySelector('.form-error');
      if (err) err.classList.remove('visible');
      initCaptcha(modalForm);
    }
    universalModal.classList.add('show');
  }

  function openCallbackModal(extraDetails) {
    if (!universalModal) return;
    modalTitle.textContent = "ФОРМА ЗВОРОТНОГО ЗВ'ЯЗКУ";
    if (modalProductBlock) modalProductBlock.style.display = 'none';
    if (modalHiddenSubject) modalHiddenSubject.value = "ФОРМА ЗВОРОТНОГО ЗВ'ЯЗКУ";
    if (modalHiddenDetails) modalHiddenDetails.value = extraDetails || '';
    if (modalSubmitBtn) modalSubmitBtn.textContent = 'Передзвоніть мені';
    if (modalForm) {
      const err = modalForm.querySelector('.form-error');
      if (err) err.classList.remove('visible');
      initCaptcha(modalForm);
    }
    universalModal.classList.add('show');
  }

  document.querySelectorAll('[data-order-product]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      const qSum = document.getElementById('quizHiddenSummary');
      const extra = (btn.id === 'quizOrderBtn' && qSum) ? qSum.value : '';
      openOrderModal(btn.getAttribute('data-order-product'), extra);
    });
  });

  document.querySelectorAll('[data-callback]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      const extra = btn.getAttribute('data-callback-note') || '';
      openCallbackModal(extra);
    });
  });

  document.querySelectorAll('.modal-close').forEach(function (closeBtn) {
    closeBtn.addEventListener('click', function () {
      const backdrop = closeBtn.closest('.modal-backdrop');
      if (backdrop) backdrop.classList.remove('show');
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) backdrop.classList.remove('show');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.show').forEach(function (b) {
        b.classList.remove('show');
      });
    }
  });

  /* 5. Interactive 6-Step Boiler Selection Quiz (Verified Drazice OKHE ONE/E Specs) */
  const quizSteps = document.querySelectorAll('.quiz-step');
  const quizFill = document.querySelector('.quiz-progress-fill');
  const quizStepText = document.querySelector('.quiz-step-label');
  const quizRecText = document.getElementById('quizRecommendedModel');
  const quizModelImg = document.getElementById('quizModelImg');
  const quizModelBadge = document.getElementById('quizModelBadge');
  const quizModelSpecs = document.getElementById('quizModelSpecs');
  const quizEngineerNote = document.getElementById('quizEngineerNote');
  const quizModelPrice = document.getElementById('quizModelPrice');
  const quizOrderBtn = document.getElementById('quizOrderBtn');
  const quizHiddenSummary = document.getElementById('quizHiddenSummary');
  let currentQuizStep = 0;

  const QUIZ_MODELS = {
    '50': {
      title: 'Бойлер Drazice OKHE ONE/E 50',
      summaryLine: 'Бойлер Drazice OKHE ONE/E 50 — 24 276 грн (50 л, факт. 41 л, для 1–2 осіб)',
      price: '24 276 грн',
      specs: "Номін. / факт. об'єм: 50 / 41 л (змішаної води 40 °C — 72 л) · Корпус: 517 × 335 × 845 мм · Сухий керамічний ТЕН 2,0 кВт · IP44",
      img: './assets/img/model-50.webp',
      alt: 'Бойлер Drazice OKHE ONE/E 50 — фото анфас у масштабі',
      badge: 'В наявності на складі',
      orderAttr: 'Бойлер Drazice OKHE ONE/E 50 (24 276 грн)',
      weightKg: '72 кг'
    },
    '80': {
      title: 'Бойлер Drazice OKHE ONE/E 80',
      summaryLine: 'Бойлер Drazice OKHE ONE/E 80 — 26 010 грн (80 л, факт. 65 л, для 2–3 осіб)',
      price: '26 010 грн',
      specs: "Номін. / факт. об'єм: 80 / 65 л (змішаної води 40 °C — 89 л) · Корпус: 517 × 335 × 1115 мм · Сухий керамічний ТЕН 2,0 кВт · IP44",
      img: './assets/img/model-80.webp',
      alt: 'Бойлер Drazice OKHE ONE/E 80 — фото анфас у масштабі',
      badge: 'Хіт вибору · В наявності на складі',
      orderAttr: 'Бойлер Drazice OKHE ONE/E 80 (26 010 грн)',
      weightKg: '111 кг'
    },
    '100': {
      title: 'Бойлер Drazice OKHE ONE/E 100',
      summaryLine: 'Бойлер Drazice OKHE ONE/E 100 — 28 050 грн (100 л, факт. 80 л, для 3–4 осіб)',
      price: '28 050 грн',
      specs: "Номін. / факт. об'єм: 100 / 80 л (змішаної води 40 °C — 113 л) · Корпус: 517 × 335 × 1325 мм · Сухий керамічний ТЕН 2,0 кВт · IP44",
      img: './assets/img/model-100.webp',
      alt: 'Бойлер Drazice OKHE ONE/E 100 — фото анфас у масштабі',
      badge: 'В наявності на складі',
      orderAttr: 'Бойлер Drazice OKHE ONE/E 100 (28 050 грн)',
      weightKg: '135 кг'
    }
  };

  function computeQuizRecommendation() {
    const peopleInput = document.querySelector('input[name="q_people"]:checked');
    const pointsInput = document.querySelector('input[name="q_points"]:checked');
    const mountInput = document.querySelector('input[name="q_mount"]:checked');
    const phaseInput = document.querySelector('input[name="q_phase"]:checked');
    const wallInput = document.querySelector('input[name="q_wall"]:checked');
    const comms = Array.from(document.querySelectorAll('input[name="q_comm"]:checked')).map(function (c) { return c.value; });

    const people = peopleInput ? peopleInput.value : '2–3 особи';
    const points = pointsInput ? pointsInput.value : '';
    const mount = mountInput ? mountInput.value : '';
    const phase = phaseInput ? phaseInput.value : '';
    const wall = wallInput ? wallInput.value : '';

    /* Honest Sizing: 50L (1-2 people), 80L (2-3 people), 100L (3-4 people) */
    let modelKey = '80';
    if (people.indexOf('1 особа') !== -1) {
      modelKey = points.indexOf('3+') !== -1 ? '80' : '50';
    } else if (people.indexOf('1–2') !== -1) {
      modelKey = points.indexOf('3+') !== -1 ? '80' : '50';
    } else if (people.indexOf('2–3') !== -1) {
      modelKey = points.indexOf('3+') !== -1 ? '100' : '80';
    } else if (people.indexOf('3–4') !== -1) {
      modelKey = '100';
    }

    const modelData = QUIZ_MODELS[modelKey] || QUIZ_MODELS['80'];

    const notes = [];
    if (points.indexOf('двоконтурним') !== -1) {
      notes.push('Працює як стабільний запас гарячої води без перепадів температури.');
    } else if (points.indexOf('3+') !== -1 && (people.indexOf('1–2') !== -1 || people.indexOf('2–3') !== -1)) {
      notes.push("Об'єм підібрано із запасом під одночасне користування ванною та кухнею.");
    }
    if (mount.indexOf('горизонтальний') !== -1) {
      notes.push('Горизонтальний монтаж дозволений без втрати гарантії (трубами вліво, рекомендована температура 65 °C, за інструкцією).');
    }
    if (wall.indexOf('Гіпсокартон') !== -1) {
      notes.push('Вага бойлера з водою — ' + modelData.weightKg + ': потрібна несуча стіна з анкерами під матеріал стіни (універсальний підвіс 300–468 мм).');
    } else if (phase.indexOf('Обмежений') !== -1) {
      notes.push('Сухий керамічний ТЕН 2,0 кВт працює від стандартної мережі 230 В (рекомендований автомат 16 А).');
    }
    if (comms.some(function (c) { return c.indexOf('майстер') !== -1; })) {
      notes.push('Порадимо перевіреного монтажника у вашому регіоні.');
    }
    if (!notes.length) {
      notes.push('У комплекті вже є запобіжний клапан і 4 кріплення. Офіційна гарантія: 5 років на бак та 2 роки на електричну частину.');
    }

    if (quizRecText) quizRecText.textContent = modelData.title;
    if (quizModelImg) {
      quizModelImg.src = modelData.img;
      quizModelImg.alt = modelData.alt;
    }
    if (quizModelBadge) quizModelBadge.textContent = modelData.badge;
    if (quizModelSpecs) quizModelSpecs.textContent = modelData.specs;
    if (quizEngineerNote) quizEngineerNote.textContent = notes.join(' ');
    if (quizModelPrice) quizModelPrice.textContent = modelData.price;
    if (quizOrderBtn) quizOrderBtn.setAttribute('data-order-product', modelData.orderAttr);

    if (quizHiddenSummary) {
      quizHiddenSummary.value = [
        '1. Кількість людей: ' + people,
        '2. Точки водорозбору: ' + (points || '-'),
        '3. Спосіб розміщення: ' + (mount || '-'),
        '4. Мережа: ' + (phase || '-'),
        '5. Приміщення та стіна: ' + (wall || '-'),
        '6. Комунікації: ' + (comms.length ? comms.join(', ') : 'Потрібне уточнення'),
        'Рекомендована модель: ' + modelData.summaryLine
      ].join('\n');
    }
  }

  function showQuizStep(idx) {
    if (!quizSteps.length) return;
    currentQuizStep = Math.max(0, Math.min(idx, quizSteps.length - 1));
    quizSteps.forEach(function (s, i) {
      s.classList.toggle('active', i === currentQuizStep);
    });
    const pct = Math.round(((currentQuizStep + 1) / quizSteps.length) * 100);
    if (quizFill) quizFill.style.width = pct + '%';
    if (quizStepText) {
      quizStepText.textContent = currentQuizStep < quizSteps.length - 1
        ? 'Крок ' + (currentQuizStep + 1) + ' із ' + (quizSteps.length - 1)
        : 'Фінальний крок — ваша персональна рекомендація готова';
    }
    if (currentQuizStep === quizSteps.length - 1) {
      computeQuizRecommendation();
    }
  }

  document.querySelectorAll('[data-quiz-next]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showQuizStep(currentQuizStep + 1);
    });
  });

  document.querySelectorAll('[data-quiz-prev]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showQuizStep(currentQuizStep - 1);
    });
  });

  /* 6. Form Validation & Verified Gateway Submission -> success.html */
  const IS_STATIC_PREVIEW = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
    || /\.github\.io$/i.test(window.location.hostname)
    || /\.netlify\.app$/i.test(window.location.hostname);

  document.querySelectorAll('form.lead-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const errEl = form.querySelector('.form-error');
      const nameInput = form.querySelector('input[name="client_name"]');
      const phoneInput = form.querySelector('input[name="client_phone"]');
      const captchaInput = form.querySelector('.captcha-ans, .captcha-input');
      const n1El = form.querySelector('.captcha-n1');
      const n2El = form.querySelector('.captcha-n2');

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const phoneVal = phoneInput ? phoneInput.value.trim() : '';
      const digits = phoneVal.replace(/\D/g, '');
      const expectedSum = (n1El && n2El)
        ? String(Number(n1El.textContent) + Number(n2El.textContent))
        : (form.dataset.captchaSum || '');
      const givenSum = captchaInput ? captchaInput.value.trim() : '';

      if (nameVal.length < 2) {
        if (errEl) {
          errEl.textContent = "Будь ласка, вкажіть ваше ім'я.";
          errEl.classList.add('visible');
        }
        return;
      }
      if (digits.length < 9 || digits.length > 15) {
        if (errEl) {
          errEl.textContent = 'Будь ласка, введіть коректний номер телефону.';
          errEl.classList.add('visible');
        }
        return;
      }
      if (!givenSum || givenSum !== expectedSum) {
        if (errEl) {
          errEl.textContent = 'Невірна відповідь у захисті від спаму. Спробуйте ще раз.';
          errEl.classList.add('visible');
        }
        initCaptcha(form);
        return;
      }

      if (errEl) errEl.classList.remove('visible');

      const subjectField = form.querySelector('input[name="form_subject"]');
      const offerRadio = form.querySelector('input[name="selected_offer"]:checked');
      const offerSelect = form.querySelector('select[name="selected_offer"]');
      const deliveryMethodField = form.querySelector('select[name="delivery_method"]');
      const deliveryAddrField = form.querySelector('input[name="delivery_address"]');
      const detailsField = form.querySelector('input[name="order_details"]');
      const channelField = form.querySelector('input[name="contact_channel"]:checked');
      const submitBtn = form.querySelector('button[type="submit"]');

      const isProductOrder = Boolean(modalProductBlock && form === modalForm && modalProductBlock.style.display !== 'none');
      const subject = subjectField ? subjectField.value : 'Заявка з лендінгу Drazice OKHE ONE/E';
      const offer = isProductOrder
        ? (offerRadio ? offerRadio.value : (offerSelect ? offerSelect.value : ''))
        : '';
      const deliveryMethod = (isProductOrder && deliveryMethodField) ? deliveryMethodField.value : '';
      const deliveryAddr = (isProductOrder && deliveryAddrField) ? deliveryAddrField.value.trim() : '';
      const channel = channelField ? channelField.value : 'Телефонний дзвінок';
      const rawDetails = detailsField ? detailsField.value : '';
      const utmData = getStoredUtm();

      const utmParts = TRACKED_PARAMS
        .filter(function (k) { return Boolean(utmData[k]); })
        .map(function (k) { return k + '=' + utmData[k]; });

      const messageBlocks = ["Зручний спосіб зв'язку: " + channel];
      if (deliveryMethod) {
        messageBlocks.push('Доставка: ' + deliveryMethod + (deliveryAddr ? ' (' + deliveryAddr + ')' : ''));
      }
      if (rawDetails) messageBlocks.push(rawDetails);
      if (utmParts.length) messageBlocks.push('Мітки реклами: ' + utmParts.join(' | '));

      const payload = {
        site_id: SITE_KEY,
        site_key: SITE_KEY,
        subject: subject,
        name: nameVal,
        phone: phoneVal,
        channel: channel,
        offer: offer,
        delivery: deliveryMethod ? (deliveryMethod + (deliveryAddr ? ', ' + deliveryAddr : '')) : '',
        message: messageBlocks.join('\n'),
        utm: utmData
      };

      const origBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Надсилаємо...';
      }

      if (IS_STATIC_PREVIEW && !MAKE_WEBHOOK_URL) {
        try {
          payload.lead_id = 'dz_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
          payload.preview_mode = true;
          sessionStorage.setItem('bogemia_last_lead', JSON.stringify(payload));
        } catch (_) {}
        window.location.href = './success.html';
        return;
      }

      function postOnce() {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;

        const sendToPhp = fetch(GATEWAY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl ? ctrl.signal : undefined
        }).catch(function () {
          return null;
        });

        const sendToMake = (MAKE_WEBHOOK_URL && MAKE_WEBHOOK_URL.length > 10)
          ? fetch(MAKE_WEBHOOK_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              signal: ctrl ? ctrl.signal : undefined
            }).catch(function () {
              return null;
            })
          : Promise.resolve(null);

        return Promise.all([sendToPhp, sendToMake]).then(function (results) {
          if (timer) clearTimeout(timer);
          const phpOk = results[0] && results[0].ok;
          const makeOk = results[1] && results[1].ok;
          if (!phpOk && !makeOk) {
            throw new Error('SUBMIT_FAILED');
          }
          return true;
        }).catch(function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
      }

      postOnce()
        .catch(function () {
          return postOnce();
        })
        .then(function () {
          try {
            payload.lead_id = 'dz_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            sessionStorage.setItem('bogemia_last_lead', JSON.stringify(payload));
          } catch (_) {}
          window.location.href = './success.html';
        })
        .catch(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origBtnText;
          }
          if (errEl) {
            errEl.innerHTML = 'Тимчасовий збій інтернет-з\'єднання — заявку ще не надіслано. Натисніть кнопку повторно або зателефонуйте нам: <a href="tel:+380676525300"><strong>+38 (067) 652-53-00</strong></a>.';
            errEl.classList.add('visible');
          }
        });
    });
  });
})();
