(function () {
  "use strict";

  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var total = slides.length;
  var current = 0;

  var bar = document.getElementById("bar");
  var counter = document.getElementById("counter");
  var btnPrev = document.getElementById("prev");
  var btnNext = document.getElementById("next");
  var dotsBox = document.getElementById("dots");
  var toastEl = document.getElementById("toast");
  var toastTimer;

  /* ---------- Titik navigasi ---------- */
  var dots = slides.map(function (s, i) {
    var b = document.createElement("button");
    b.setAttribute("aria-label", "Slide " + (i + 1) + ": " + (s.dataset.title || ""));
    b.title = (i + 1) + ". " + (s.dataset.title || "");
    b.addEventListener("click", function () { show(i); });
    dotsBox.appendChild(b);
    return b;
  });

  /* ---------- Tampilkan slide ---------- */
  function show(n, skipHash) {
    n = Math.max(0, Math.min(total - 1, n));
    slides.forEach(function (s, i) {
      s.classList.toggle("active", i === n);
      s.classList.toggle("prev", i < n);
      s.setAttribute("aria-hidden", i === n ? "false" : "true");
    });
    dots.forEach(function (d, i) { d.classList.toggle("on", i === n); });
    slides[n].scrollTop = 0;
    current = n;
    bar.style.width = ((n + 1) / total * 100) + "%";
    counter.textContent = (n + 1) + " / " + total;
    btnPrev.disabled = n === 0;
    btnNext.disabled = n === total - 1;
    document.title = (n === 0 ? "" : (n + 1) + ". " + slides[n].dataset.title + " · ") + "Modal Prompt AI, Jadi Website Belajar";
    if (!skipHash) {
      try { history.replaceState(null, "", "#" + (n + 1)); } catch (e) { location.hash = "#" + (n + 1); }
    }
  }

  function fromHash() {
    var n = parseInt(location.hash.replace("#", ""), 10);
    return isNaN(n) ? 0 : n - 1;
  }

  btnPrev.addEventListener("click", function () { show(current - 1); });
  btnNext.addEventListener("click", function () { show(current + 1); });
  window.addEventListener("hashchange", function () { show(fromHash(), true); });

  document.querySelectorAll("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      show(b.dataset.go === "first" ? 0 : current + 1);
    });
  });

  /* ---------- Keyboard ---------- */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowRight": case "PageDown": case " ":
        if (e.key === " " && /^(BUTTON|A)$/.test(document.activeElement.tagName)) return;
        e.preventDefault(); show(current + 1); break;
      case "ArrowLeft": case "PageUp":
        e.preventDefault(); show(current - 1); break;
      case "Home": show(0); break;
      case "End": show(total - 1); break;
      case "n": case "N": toggleNotes(); break;
      case "f": case "F": toggleFull(); break;
    }
  });

  /* ---------- Swipe (HP) ---------- */
  var sx = 0, sy = 0;
  var stage = document.getElementById("stage");
  stage.addEventListener("touchstart", function (e) {
    sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY;
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      show(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* ---------- Catatan pembicara ---------- */
  var btnNotes = document.getElementById("btnNotes");
  function toggleNotes() {
    var on = document.body.classList.toggle("show-notes");
    btnNotes.classList.toggle("on", on);
    toast(on ? "Catatan pembicara ditampilkan" : "Catatan pembicara disembunyikan");
  }
  btnNotes.addEventListener("click", toggleNotes);

  /* ---------- Layar penuh ---------- */
  var btnFull = document.getElementById("btnFull");
  function toggleFull() {
    if (!document.fullscreenEnabled) { toast("Layar penuh tidak didukung browser ini"); return; }
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(function () {});
  }
  btnFull.addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", function () {
    btnFull.classList.toggle("on", !!document.fullscreenElement);
  });

  /* ---------- Toast ---------- */
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  /* ---------- Tombol salin prompt ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var el = document.getElementById(btn.dataset.copy);
      var clone = el.cloneNode(true);
      clone.querySelectorAll("br").forEach(function (br) { br.replaceWith("\n"); });
      var text = clone.textContent.trim();
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { toast("Prompt disalin ✔"); },
          function () { fallbackCopy(text); });
      } else {
        fallbackCopy(text);
      }
    });
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("Prompt disalin ✔"); }
    catch (e) { toast("Gagal menyalin, salin manual ya"); }
    document.body.removeChild(ta);
  }

  /* ---------- Kuis contoh (slide 7) ---------- */
  var quiz = document.getElementById("quiz");
  var fb = document.getElementById("quizFb");
  if (quiz) {
    var opts = quiz.querySelectorAll(".opt");
    opts.forEach(function (o) {
      o.addEventListener("click", function () {
        var ok = o.dataset.correct === "true";
        opts.forEach(function (x) { x.disabled = true; });
        o.classList.add(ok ? "right" : "wrong");
        if (!ok) quiz.querySelector("[data-correct='true']").classList.add("right");
        fb.textContent = ok
          ? "🎉 Benar! Sinar matahari memanaskan air laut hingga menguap."
          : "Belum tepat. Jawaban yang benar: pemanasan sinar matahari.";
        fb.style.color = ok ? "var(--green)" : "var(--coral)";
        var retry = document.createElement("button");
        retry.className = "btn small";
        retry.textContent = "Ulangi";
        retry.addEventListener("click", resetQuiz);
        fb.appendChild(document.createElement("br"));
        fb.appendChild(retry);
      });
    });
  }
  function resetQuiz() {
    quiz.querySelectorAll(".opt").forEach(function (x) {
      x.disabled = false; x.classList.remove("right", "wrong");
    });
    fb.textContent = "Coba klik salah satu jawaban 👆";
    fb.style.color = "";
  }

  /* ---------- Timeline live demo (slide 12) ---------- */
  document.querySelectorAll("#timeline li").forEach(function (li) {
    li.addEventListener("click", function () { li.classList.toggle("done"); });
  });

  /* ---------- Mulai ---------- */
  show(fromHash(), true);
})();
