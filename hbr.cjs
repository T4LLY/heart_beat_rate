// npm i incyclist-ant-plus node-osc
const { AntDevice } = require("incyclist-ant-plus/lib/bindings");
const { HeartRateSensor } = require("incyclist-ant-plus");
const { Client } = require("node-osc");

const DEVICE_ID = 15457;      // あなたの心拍計ID
const OSC_IP = "127.0.0.1";
const OSC_PORT = 9000;

const osc = new Client(OSC_IP, OSC_PORT);

async function main() {
  // ★ ここで「起動待ちタイムアウト」を指定できる :contentReference[oaicite:2]{index=2}
  const ant = new AntDevice({ startupTimeout: 5000 });
  const ok = await ant.open();
  if (!ok) throw new Error("ANT+ stick open failed (not found / startup timeout)");

  const channel = ant.getChannel();
  channel.attach(new HeartRateSensor());

  let prev = -1;
  let lastSeen = Date.now();

  channel.on("data", (profile, id, data) => {
    // profile/id の表記は環境で揺れるので、最初は console.log(profile,id,data) 推奨
    if (DEVICE_ID && id !== DEVICE_ID) return;

    const hr =
      data?.ComputedHeartRate ??
      data?.computedHeartRate ??
      data?.heartRate ??
      data?.HeartRate;

    if (typeof hr === "number" && hr > 0 && hr !== prev) {
      osc.send("/chatbox/input", `心拍数 : ${hr}`, true, false);
      console.log(`HR ${id}: ${hr} bpm`);
      prev = hr;
      lastSeen = Date.now();
    }
  });

  // ★ スキャン自体にも timeout を付けられる :contentReference[oaicite:3]{index=3}
  await channel.startScanner({ timeout: 15000 });

  // 「USB read timeout」系が出ても、アプリ側で“無反応なら再起動”が一番堅い
  setInterval(() => {
    if (Date.now() - lastSeen > 10_000) {
      console.warn("No HR data for 10s -> exit (restart by supervisor)");
      process.exit(1);
    }
  }, 1000);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});