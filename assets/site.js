/* Toneva site scripts: header sizing, mobile menu, fellow artists popup,
   gallery lightbox and the contact form. */

/* The header and footer heights are stored in CSS variables, so the home
   page image fits exactly between them. */
(function () {
  var root = document.documentElement;
  function measure() {
    var header = document.querySelector("header.section-header");
    var footer = document.querySelector("footer");
    if (header) root.style.setProperty("--hdr-h", header.offsetHeight + "px");
    if (footer) root.style.setProperty("--ftr-h", footer.offsetHeight + "px");
  }
  measure();
  addEventListener("resize", measure);
  addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();

/* Mobile menu button. */
(function () {
  var button = document.querySelector(".hamburger");
  var menu = document.querySelector(".header-controls");
  if (!button || !menu) return;
  button.addEventListener("click", function () {
    menu.classList.toggle("expanded");
    button.classList.toggle("expanded");
    button.textContent = button.classList.contains("expanded") ? "✕" : "☰";
  });
})();

/* "Fellow artists" popup in the footer. */
(function () {
  var toggle = document.getElementById("artists-toggle");
  var popup = document.getElementById("artists-popup");
  if (!toggle || !popup) return;
  toggle.addEventListener("click", function (event) {
    event.stopPropagation();
    popup.classList.toggle("is-open");
  });
  document.addEventListener("click", function (event) {
    if (popup.classList.contains("is-open") && !popup.contains(event.target) && event.target !== toggle) {
      popup.classList.remove("is-open");
    }
  });
})();

/* Gallery lightbox: click an image to view it full screen; arrows, keyboard
   and swipe move between images; the mouse wheel zooms, dragging pans. */
function setUpGallery(gallery) {
  var images = gallery.querySelectorAll("[data-album-image]");
  var modal = gallery.querySelector(".modal");
  var frame = gallery.querySelector(".modal-image-container");
  var big = gallery.querySelector(".modal-image");
  var closeButton = gallery.querySelector(".modal-close");
  var nextButton = gallery.querySelector(".modal-next");
  var prevButton = gallery.querySelector(".modal-prev");
  if (!images.length || !modal || !frame || !big || !closeButton || !nextButton || !prevButton) return;

  var last = images.length - 1;
  var zoom = 1, x = 0, y = 0;
  var dragging = false, dragStart = { x: 0, y: 0 };
  var touchX = 0, touchY = 0;

  function applyZoom() {
    big.style.transform = "translate(" + x + "px, " + y + "px) scale(" + zoom + ")";
  }
  function resetZoom() {
    zoom = 1; x = 0; y = 0;
    applyZoom();
    frame.style.cursor = "zoom-in";
  }
  function show(index) {
    var image = gallery.querySelector('[data-album-image][data-index="' + index + '"]');
    if (!image) return;
    big.setAttribute("src", image.dataset.full || image.src);
    big.dataset.index = String(index);
    prevButton.style.display = index === 0 ? "none" : "flex";
    nextButton.style.display = index === last ? "none" : "flex";
  }
  function step(direction) {
    resetZoom();
    var index = parseInt(big.dataset.index || "0", 10) + direction;
    if (index >= 0 && index <= last) show(index);
  }

  images.forEach(function (image) {
    image.closest(".item").addEventListener("click", function () {
      show(parseInt(image.dataset.index || "0", 10));
      modal.showModal();
    });
  });
  modal.addEventListener("close", resetZoom);
  closeButton.addEventListener("click", function () { modal.close(); });
  modal.addEventListener("click", function (event) {
    if (event.target === modal) modal.close();
  });
  nextButton.addEventListener("click", function () { step(1); });
  prevButton.addEventListener("click", function () { step(-1); });
  document.addEventListener("keydown", function (event) {
    if (!modal.open) return;
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "Escape") modal.close();
  });

  frame.addEventListener("wheel", function (event) {
    event.preventDefault();
    var pointX = (event.clientX - x) / zoom;
    var pointY = (event.clientY - y) / zoom;
    zoom = Math.max(1, Math.min(zoom * Math.exp(-event.deltaY / 100), 8));
    x = event.clientX - pointX * zoom;
    y = event.clientY - pointY * zoom;
    applyZoom();
    frame.style.cursor = zoom > 1 ? "grab" : "zoom-in";
  });
  frame.addEventListener("mousedown", function (event) {
    if (zoom <= 1) return;
    event.preventDefault();
    dragging = true;
    dragStart = { x: event.clientX - x, y: event.clientY - y };
    frame.style.cursor = "grabbing";
  });
  frame.addEventListener("mouseup", function () {
    if (zoom <= 1) return;
    dragging = false;
    frame.style.cursor = "grab";
  });
  frame.addEventListener("mousemove", function (event) {
    if (!dragging) return;
    event.preventDefault();
    x = event.clientX - dragStart.x;
    y = event.clientY - dragStart.y;
    applyZoom();
  });
  frame.addEventListener("touchstart", function (event) {
    if (zoom > 1) return;
    touchX = event.changedTouches[0].screenX;
    touchY = event.changedTouches[0].screenY;
  });
  frame.addEventListener("touchend", function (event) {
    if (zoom > 1) return;
    var dx = event.changedTouches[0].screenX - touchX;
    var dy = event.changedTouches[0].screenY - touchY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
  });
}
document.querySelectorAll(".gallery-component-wrapper").forEach(setUpGallery);

/* Contact form: sends the message with FormSubmit to the address set under
   Footer in WordPress (the form's data-to). */
(function () {
  var form = document.getElementById("contact-form");
  if (!form) return;
  var TO = form.dataset.to;
  var status = document.getElementById("cf-status");
  var button = form.querySelector("button");
  function value(id) { return document.getElementById(id).value; }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (value("cf-honey")) return; // filled in by spam robots only
    if (!form.checkValidity()) { form.reportValidity(); return; }
    button.disabled = true;
    status.className = "contact-status";
    status.textContent = form.dataset.sending;
    fetch("https://formsubmit.co/ajax/" + TO, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email: value("cf-email"),
        subject: value("cf-subject"),
        message: value("cf-message"),
        _subject: value("cf-subject"),
        _replyto: value("cf-email"),
        _template: "table",
        _captcha: "false"
      })
    })
      .then(function (response) {
        return response.json().then(function (json) {
          if (!response.ok || json.success === "false" || json.success === false) throw new Error("not sent");
        });
      })
      .then(function () {
        form.reset();
        status.className = "contact-status ok";
        status.textContent = form.dataset.sent;
      })
      .catch(function () {
        status.className = "contact-status err";
        status.textContent = form.dataset.notSent;
      })
      .then(function () { button.disabled = false; });
  });
})();

/* The message of the last upload to GitHub, in the footer: the commit
   message of the newest version GitHub Pages has finished putting online.
   Kept for two minutes per tab, so browsing does not ask GitHub every time. */
(function () {
  var item = document.querySelector(".upload-message[data-repo]");
  if (!item || !window.fetch) return;
  var api = "https://api.github.com/repos/" + item.dataset.repo;
  var KEY = "toneva-upload";

  function show(upload) {
    item.textContent = upload.message;
    item.title = upload.date ? new Date(upload.date).toLocaleString() : "";
    item.hidden = false;
  }
  function get(url) {
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  // The newest deployment whose last status is "success", among the latest few.
  function liveDeployment(list, i) {
    if (i >= list.length) return Promise.reject(new Error("none live"));
    return get(list[i].statuses_url + "?per_page=1").then(function (statuses) {
      return statuses.length && statuses[0].state === "success" ? list[i] : liveDeployment(list, i + 1);
    });
  }

  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (saved && Date.now() - saved.at < 120000) return show(saved);
  } catch (e) {}

  get(api + "/deployments?environment=github-pages&per_page=4")
    .then(function (list) { return liveDeployment(list, 0); })
    .then(function (deployment) { return get(api + "/commits/" + deployment.sha); })
    .catch(function () { return get(api + "/commits/HEAD"); }) // no Pages deployments: the newest commit
    .then(function (commit) {
      var upload = { message: commit.commit.message.split("\n")[0], date: commit.commit.committer.date, at: Date.now() };
      try { sessionStorage.setItem(KEY, JSON.stringify(upload)); } catch (e) {}
      show(upload);
    })
    .catch(function () {}); // GitHub not reachable: nothing is shown
})();
