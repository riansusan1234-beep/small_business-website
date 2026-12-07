// Shared: the enquiry counter in the navigation bar (remembered between pages),
// and on the menu page the live bill, the details check and the "copy and open Instagram DM" button.
(function () {
  var DM = "https://ig.me/m/krs_anthe_mum";
  var KEY = "kam-enquiry";
  var items = [];
  function load() {
    try { items = (JSON.parse(localStorage.getItem(KEY)) || []).filter(function (it) { return it && it.id && it.qty > 0; }); } catch (e) { items = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* storage blocked: the bill still works on this page */ } }
  function showCount() {
    var el = document.getElementById("count");
    if (el) { el.textContent = items.reduce(function (n, it) { return n + it.qty; }, 0); }
  }
  function money(n) { return "₹" + n.toLocaleString("en-IN"); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  load();
  showCount();

  var billEl = document.getElementById("bill");
  if (!billEl) { return; }
  var emptyEl = document.getElementById("bill-empty");
  var totalEl = document.getElementById("total");
  var cakeNote = document.getElementById("cake-note");
  var nameEl = document.getElementById("name");
  var phoneEl = document.getElementById("phone");
  var placeEl = document.getElementById("place");
  var howEl = document.getElementById("how");
  var dateEl = document.getElementById("date");
  var notesEl = document.getElementById("notes");
  var message = document.getElementById("message");
  var sendBtn = document.getElementById("send");
  var statusEl = document.getElementById("status");
  var touched = false;

  // Orders need at least 1 week's notice, so the earliest date is 7 days from today.
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var soon = new Date();
  soon.setDate(soon.getDate() + 7);
  var minDate = soon.getFullYear() + "-" + pad(soon.getMonth() + 1) + "-" + pad(soon.getDate());
  dateEl.min = minDate;

  function toast(text) {
    var t = document.getElementById("toast");
    if (!t || !window.bootstrap) { return; }
    t.querySelector(".toast-body").textContent = text;
    window.bootstrap.Toast.getOrCreateInstance(t, { delay: 2500 }).show();
  }

  function button(text, label, onClick, cls) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = text; b.className = cls || "";
    b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick);
    return b;
  }

  // Draw the bill: one row per item with a quantity stepper and its amount, then the total.
  function render() {
    billEl.innerHTML = "";
    var total = 0, hasCake = false;
    items.forEach(function (it, i) {
      if (it.cake) { hasCake = true; } else { total += it.price * it.qty; }
      var row = document.createElement("li");
      row.className = "bill-row d-flex flex-wrap align-items-center gap-2 py-2";
      var info = document.createElement("div");
      info.className = "me-auto";
      var title = document.createElement("strong");
      title.textContent = cap(it.name);
      var rate = document.createElement("div");
      rate.className = "note small";
      rate.textContent = it.cake ? "Price depends on weight and decoration" : money(it.price) + " each";
      info.appendChild(title); info.appendChild(rate);
      var step = document.createElement("div");
      step.className = "stepper";
      var qty = document.createElement("span");
      qty.textContent = it.qty;
      step.appendChild(button("−", "One less " + it.name, function () { it.qty -= 1; if (it.qty < 1) { items.splice(i, 1); } touched = true; save(); render(); }));
      step.appendChild(qty);
      step.appendChild(button("+", "One more " + it.name, function () { it.qty += 1; touched = true; save(); render(); }));
      var amount = document.createElement("span");
      amount.className = "amount-col text-end";
      amount.textContent = it.cake ? "On quote" : money(it.price * it.qty);
      var remove = button("Remove", "Remove " + it.name, function () { items.splice(i, 1); touched = true; save(); render(); }, "btn btn-link btn-sm");
      row.appendChild(info); row.appendChild(step); row.appendChild(amount); row.appendChild(remove);
      billEl.appendChild(row);
    });
    emptyEl.classList.toggle("d-none", items.length > 0);
    totalEl.textContent = money(total);
    cakeNote.classList.toggle("d-none", !hasCake);
    showCount();
    update(total);
  }

  // Check the details and either say what is missing or build the message.
  function update(total) {
    var problems = [];
    var hasCake = items.some(function (it) { return it.cake; });
    if (!items.length) { problems.push("Add at least one item from the menu."); }
    if (!nameEl.value.trim()) { problems.push("Enter your name."); }
    if (!dateEl.value || dateEl.value < minDate) { problems.push("Choose a date at least 1 week from today."); }
    if (hasCake && placeEl.value === "outside") { problems.push("Cakes are sold only in Kerala. Remove the cake or change your location."); }
    if (problems.length) {
      message.value = "";
      sendBtn.disabled = true;
      statusEl.textContent = touched ? problems.join(" ") : "Add items from the menu, then fill in your details.";
      return;
    }
    var when = new Date(dateEl.value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    var lines = ["Hi krs_anthe_mum, I would like to enquire about an order.", "", "Order:"];
    items.forEach(function (it) {
      lines.push("- " + it.qty + " x " + it.name + (it.cake ? " (price depends on weight and decoration)" : " at " + money(it.price) + " each = " + money(it.price * it.qty)));
    });
    lines.push("Total (cookies and brownies): " + money(total));
    if (hasCake) { lines.push("Custom cake: price to be confirmed."); }
    lines.push("", "Name: " + nameEl.value.trim());
    if (phoneEl.value.trim()) { lines.push("Phone: " + phoneEl.value.trim()); }
    lines.push("Location: " + (placeEl.value === "kerala" ? "Kerala" : "outside Kerala, in India"));
    lines.push("Delivery or pickup: " + howEl.value);
    lines.push("Needed by: " + when);
    if (notesEl.value.trim()) { lines.push("Notes: " + notesEl.value.trim()); }
    lines.push("", "Please confirm the price and whether delivery or pickup works for my area.");
    message.value = lines.join("\n");
    sendBtn.disabled = false;
    statusEl.textContent = "";
  }

  function copyText(text, done, fail) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      try { message.select(); document.execCommand("copy"); done(); } catch (e) { fail(); }
    }
  }

  // Instagram cannot receive a pre-written message from a website, so copy it and open the DM in one tap.
  sendBtn.addEventListener("click", function () {
    copyText(message.value,
      function () { statusEl.textContent = "Message copied. In the Instagram chat, tap the message box, paste, and send."; },
      function () { statusEl.textContent = "Could not copy. Select the message above, copy it, then paste it in the chat."; });
    window.open(DM, "_blank", "noopener");
  });

  // "Add to enquiry" buttons on the menu.
  Array.prototype.forEach.call(document.querySelectorAll(".add"), function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-id");
      var found = items.filter(function (it) { return it.id === id; })[0];
      if (found) { found.qty += 1; } else {
        items.push({ id: id, name: btn.getAttribute("data-name"), qty: 1, cake: btn.hasAttribute("data-cake"), price: Number(btn.getAttribute("data-price")) || 0 });
      }
      touched = true; save(); render();
      toast("Added: " + btn.getAttribute("data-name"));
    });
  });
  document.getElementById("clear").addEventListener("click", function () { items = []; save(); render(); });
  [nameEl, phoneEl, placeEl, howEl, dateEl, notesEl].forEach(function (el) {
    el.addEventListener("input", function () { touched = true; render(); });
  });
  render();
})();
