/**
 * Contact form: there is no server, so submitting opens the visitor's email app
 * with a pre-filled message addressed to support. Nothing is sent until they send it.
 */
(function () {
  var form = document.getElementById("contactForm");
  if (!form) return;
  var status = document.getElementById("contactStatus");
  var email = (window.SITE && SITE.email) || "stayreviewsupport@gmail.com";

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("cName").value.trim();
    var from = document.getElementById("cEmail").value.trim();
    var topic = document.getElementById("cTopic").value;
    var message = document.getElementById("cMessage").value.trim();

    var body = [
      "Hello StayReview Support,",
      "",
      message,
      "",
      "Name: " + name,
      "Email: " + from
    ].join("\n");

    var url =
      "mailto:" + email +
      "?subject=" + encodeURIComponent(topic + " — " + name) +
      "&body=" + encodeURIComponent(body);

    window.location.href = url;
    status.classList.remove("hidden");
  });
})();
