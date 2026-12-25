/* Analytics y eventos de conversión para ROOMSEDITION */
(function() {
  'use strict';
  
  // Configuración de analytics
  window.REAnalytics = {
    enabled: false,
    events: {},
    
    // Inicializar analytics (reemplazar con tu implementation real)
    init: function(config) {
      this.enabled = true;
      this.config = config || {};
      console.log('Analytics initialized for ROOMSEDITION');
    },
    
    // Registrar evento
    track: function(event, data) {
      if (!this.enabled) return;
      
      const eventData = {
        event: event,
        timestamp: new Date().toISOString(),
        page: window.location.pathname,
        url: window.location.href,
        ...data
      };
      
      // Guardar en sessionStorage para enviar después
      try {
        const events = JSON.parse(sessionStorage.getItem('re-events') || '[]');
        events.push(eventData);
        sessionStorage.setItem('re-events', JSON.stringify(events));
      } catch (e) {}
      
      // Enviar a servidor si está configurado
      if (this.config.endpoint) {
        fetch(this.config.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(eventData)
        }).catch(err => console.log('Analytics send failed:', err));
      }
      
      // console.log('Analytics event:', event, data);
    },
    
    // Eventos específicos
    searchSubmit: function(filters) {
      this.track('search_submit', {
        filters: filters,
        timestamp: Date.now()
      });
    },
    
    cardClick: function(cardId, cardType) {
      this.track('card_click', {
        card_id: cardId,
        card_type: cardType,
        timestamp: Date.now()
      });
    },
    
    formInteraction: function(formId, field, value) {
      this.track('form_interaction', {
        form_id: formId,
        field: field,
        value: value,
        timestamp: Date.now()
      });
    },
    
    conversion: function(conversionType, details) {
      this.track('conversion', {
        type: conversionType,
        details: details,
        timestamp: Date.now()
      });
    }
  };
  
  // Inicializar con delay para no bloquear la carga
  setTimeout(() => {
    window.REAnalytics.init({
      endpoint: null // Configurar con tu endpoint real
    });
  }, 2000);
  
  // Rastrear interacciones con el buscador
  const searchForm = document.getElementById('search');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const filters = {
        city: document.getElementById('sCity').value.trim(),
        dateIn: document.getElementById('sIn').value,
        dateOut: document.getElementById('sOut').value,
        pax: document.getElementById('sPax').value,
        type: document.getElementById('sSubtype').value,
        mode: searchForm.dataset.mode
      };
      
      window.REAnalytics.searchSubmit(filters);
      
      // Proceder con la búsqueda real
      const q = new URLSearchParams();
      if (filters.city) q.set('ciudad', filters.city);
      if (filters.dateIn) q.set('fecha', filters.dateIn);
      if (filters.type) q.set('tipo', filters.type);
      
      const ev = searchForm.dataset.mode === 'events';
      if (!ev && filters.dateOut) q.set('salida', filters.dateOut);
      if (/^\d{1,5}$/.test(filters.pax) && Number(filters.pax) > 0) q.set('pax', filters.pax);
      
      location.href = (ev ? 'eventos.html' : 'habitaciones.html') + (q.toString() ? '?' + q : '');
    });
  }
  
  // Rastrear clics en tarjetas
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.live-card');
    if (card) {
      const link = card.querySelector('a');
      if (link && link.href) {
        const urlParams = new URLSearchParams(new URL(link.href).search);
        const id = urlParams.get('id');
        if (id) {
          window.REAnalytics.cardClick(id, 'listing');
        }
      }
    }
  });
  
  // Rastrear interacciones con formularios
  document.addEventListener('input', (e) => {
    const input = e.target.closest('input, select, textarea');
    if (input && input.form) {
      window.REAnalytics.formInteraction(input.form.id || 'unknown', input.name || input.id, input.value);
    }
  });
  
  // Guardar eventos pendientes en localStorage cuando se abandona la página
  window.addEventListener('beforeunload', () => {
    try {
      const events = JSON.parse(sessionStorage.getItem('re-events') || '[]');
      if (events.length > 0) {
        localStorage.setItem('re-pending-events', JSON.stringify(events));
        sessionStorage.removeItem('re-events');
      }
    } catch (e) {}
  });
  
  // Enviar eventos pendientes al cargar
  window.addEventListener('load', () => {
    try {
      const pending = localStorage.getItem('re-pending-events');
      if (pending) {
        const events = JSON.parse(pending);
        if (window.REAnalytics.config.endpoint) {
          fetch(window.REAnalytics.config.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(events)
          }).then(() => localStorage.removeItem('re-pending-events'));
        }
      }
    } catch (e) {}
  });
  
  // Exponer para uso externo
  window.REAnalytics.track = window.REAnalytics.track.bind(window.REAnalytics);
  window.REAnalytics.searchSubmit = window.REAnalytics.searchSubmit.bind(window.REAnalytics);
  window.REAnalytics.cardClick = window.REAnalytics.cardClick.bind(window.REAnalytics);
  window.REAnalytics.formInteraction = window.REAnalytics.formInteraction.bind(window.REAnalytics);
  window.REAnalytics.conversion = window.REAnalytics.conversion.bind(window.REAnalytics);
  
})();
