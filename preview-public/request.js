(()=> {
  'use strict';
  const dialog = document.getElementById('request-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const form = document.getElementById('request-preview');
  const fields = form.querySelector('fieldset');
  const notice = document.getElementById('request-notice');
  const initialNotice = notice.textContent;
  const contact = form.elements.namedItem('contact');
  const contactType = form.elements.namedItem('contact_type');
  const titles = Object.freeze({
    performance: 'Пригласить артиста',
    composition: 'Заказать композицию',
    press: 'Запросить материалы для СМИ',
    other: 'Обсудить сотрудничество'
  });
  const expectedVersion = form.dataset.consentVersion || '';
  const safeOrigin = location.protocol === 'https:' ||
    (location.protocol === 'http:' && ['localhost','127.0.0.1'].includes(location.hostname));
  let opener = null, generation = 0, config = null, sending = false;
  function reset() {
    generation++;
    config = null;
    fields.disabled = true;
    form.reset();
    contact.type = 'tel';
    notice.textContent = initialNotice;
  }
  function contactMode() {
    contact.type = contactType.value === 'email' ? 'email' : 'tel';
    contact.placeholder = contactType.value === 'email' ? 'Электронная почта' : 'Телефон';
  }
  contactType.addEventListener('change', contactMode);
  async function localFetch(path, options={}) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), 12000);
    try {
      return await fetch(path, {...options, credentials:'same-origin', cache:'no-store',
        redirect:'error', referrerPolicy:'no-referrer', signal:controller.signal});
    } finally { clearTimeout(timer); }
  }
  async function prepare() {
    if (!safeOrigin || !expectedVersion || expectedVersion.length>100) return;
    const run = generation;
    notice.textContent = 'Проверяем доступность формы…';
    try {
      const response = await localFetch('/api/request-config/');
      if (!response.ok) throw Error('unavailable');
      const data = await response.json();
      if (run!==generation || !dialog.open) return;
      if (data.enabled!==true || data.consentVersion!==expectedVersion ||
          typeof data.csrfToken!=='string' || !/^[a-zA-Z0-9]{64}$/.test(data.csrfToken)) throw Error('config');
      config = {version:data.consentVersion, token:data.csrfToken};
      fields.disabled = false;
      notice.textContent = 'Укажите только сведения, необходимые для ответа. Не добавляйте документы, данные о здоровье, банковские реквизиты или данные третьих лиц.';
    } catch {
      if (run===generation && dialog.open) {
        config = null;
        fields.disabled = true;
        notice.textContent = 'Прием заявок временно недоступен. Свяжитесь с директором по телефону.';
      }
    }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!safeOrigin || !config || fields.disabled || sending || !dialog.open || !form.reportValidity()) return;
    const f = new FormData(form);
    const payload = {};
    for (const key of ['name','contact_type','contact','kind','location_date','details']) payload[key] = String(f.get(key)||'');
    payload.consent = form.elements.namedItem('consent').checked === true;
    payload.consent_version = config.version;
    if (!payload.consent) return;
    sending = true;
    fields.disabled = true;
    notice.textContent = 'Отправляем заявку…';
    const close = dialog.querySelector('.request-close');
    close.disabled = true;
    try {
      const response = await localFetch('/api/requests/', {method:'POST',
        headers:{'Content-Type':'application/json','X-CSRFToken':config.token},
        body:JSON.stringify(payload)});
      if (response.status===400) {
        fields.disabled = false;
        notice.textContent = 'Проверьте заполнение полей и согласие. Если ошибка повторится, свяжитесь с директором.';
        return;
      }
      if (response.status!==201) throw Error('not confirmed');
      const data = await response.json();
      if (data.received!==true || typeof data.id!=='string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id)) throw Error('invalid receipt');
      config = null;
      form.reset();
      notice.textContent = 'Заявка принята. Номер обращения: '+data.id+'.';
    } catch {
      config = null;
      form.reset();
      notice.textContent = 'Не удалось подтвердить отправку. Чтобы избежать повторной заявки, свяжитесь с директором.';
    } finally {
      sending = false;
      close.disabled = false;
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-request], a[href="#cooperation"]');
    if (!link || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (dialog.open) return;
    reset();
    const kind = Object.hasOwn(titles, link.dataset.request) ? link.dataset.request : 'other';
    opener = link;
    dialog.querySelector('#request-kind').value = kind;
    dialog.querySelector('#request-title').textContent = titles[kind];
    document.querySelectorAll('.ambient-video').forEach(video => video.pause());
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.request-close').focus({preventScroll:true});
    prepare();
  }, true);
  dialog.querySelector('.request-close').addEventListener('click', () => {if(!sending)dialog.close();});
  dialog.addEventListener('cancel', event => {if(sending)event.preventDefault();});
  dialog.addEventListener('click', event => {
    if(sending || event.target!==dialog) return;
    const r = dialog.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    reset();
    opener?.focus({preventScroll:true});
    opener = null;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelectorAll('.page.active .ambient-video:not([data-paused])').forEach(video => video.play().catch(()=>{}));
  });
})();