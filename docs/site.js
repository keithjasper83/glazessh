"use strict";

const channelStatus = document.querySelector("#channel-status");
const activationStatus = document.querySelector("#activation-status");
const downloadRows = document.querySelectorAll("[data-platform]");

async function request(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: payload === undefined ? "GET" : "POST",
    headers: payload === undefined ? {} : { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store"
  });
  if (!response.headers.get("Content-Type")?.startsWith("application/json")) {
    throw new Error("The beta service is currently unavailable.");
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "The beta service is currently unavailable.");
  }
  return result;
}

async function showChannel() {
  let channel;
  try {
    channel = await request("./api/beta");
  } catch {
    if (channelStatus) channelStatus.textContent = "Beta installers have not been published here.";
    if (activationStatus) activationStatus.textContent = "Activation is currently unavailable.";
    for (const row of downloadRows) row.lastElementChild.textContent = "Not yet available";
    return;
  }

  if (channelStatus) {
    channelStatus.textContent = channel.enrollmentOpen
      ? "Download the installer for your system, then activate the beta."
      : "New beta enrollment is closed. Existing members can restore their access.";
    document.querySelector("#activation-link").hidden = false;
  }
  for (const row of downloadRows) {
    const releases = channel.releases.filter(release => release.platform === row.dataset.platform);
    if (!releases.length || !channel.enrollmentOpen) {
      row.lastElementChild.textContent = releases.length ? "For members" : "Not yet available";
      continue;
    }
    const links = document.createElement("span");
    for (const release of releases) {
      const link = document.createElement("a");
      link.href = release.url;
      link.textContent = "Download " + release.architecture;
      if (links.childNodes.length) links.append(" / ");
      links.append(link);
    }
    row.lastElementChild.replaceWith(links);
  }
  if (activationStatus) {
    activationStatus.textContent = channel.enrollmentOpen
      ? "Use the same email address to restore access on another installation."
      : "New enrollment is closed. Use the email address you previously activated.";
    document.querySelector("#request-code").hidden = false;
  }
}

const requestCode = document.querySelector("#request-code");
const verifyCode = document.querySelector("#verify-code");
if (requestCode && verifyCode) {
  let email;
  function handle(form, action) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        await action(new FormData(form));
      } catch (error) {
        activationStatus.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  }
  handle(requestCode, async data => {
    const address = data.get("email");
    await request("./api/beta/code", { email: address });
    email = address;
    document.querySelector("#activation-result").hidden = true;
    verifyCode.hidden = false;
    activationStatus.textContent = "If this address can activate, its code will arrive shortly.";
    verifyCode.querySelector("input").focus();
  });
  handle(verifyCode, async data => {
    const result = await request("./api/beta/activate", { email, code: data.get("code") });
    const download = document.querySelector("#receipt-download");
    if (download.href.startsWith("blob:")) URL.revokeObjectURL(download.href);
    download.href = URL.createObjectURL(new Blob([result.receipt], { type: "application/octet-stream" }));
    activationStatus.textContent = "Your beta access expires on "
      + new Date(result.expiresAt).toLocaleString() + ".";
    const updates = document.querySelector("#member-updates");
    updates.replaceChildren();
    for (const release of result.releases) {
      const entry = document.createElement("li");
      const link = document.createElement("a");
      link.href = release.url;
      link.textContent = release.platform + " " + release.architecture + " · " + release.version;
      entry.append(link);
      updates.append(entry);
    }
    document.querySelector("#activation-result").hidden = false;
  });
}

showChannel();
