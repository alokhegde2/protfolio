// The page always opens light, whatever the visitor's device uses.
document.getElementById("theme").addEventListener("click", ({ currentTarget: button }) => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  button.setAttribute("aria-pressed", dark);
  button.querySelector("use").setAttribute("href", dark ? "#sun" : "#moon");
});

// The demo in "Try the controls". It follows the rules in the app's HandlebarRide.kt.
const songs = ["Mountain Road", "Long Way Home", "Monsoon Ride", "Tea Stall Stop"];
const audio = new Audio();
let song = 0, playing = false, volume = 6;

const $ = (id) => document.getElementById(id);
const views = document.querySelectorAll("[data-view]");
const moments = document.querySelectorAll(".moments button");
const playingText = () => `${playing ? "Playing" : "Paused:"} ${songs[song]}`;

const skip = (step) => { song = (song + songs.length + step) % songs.length; playing = true; };

// Makes the sound and the music card match the state. A call holds the music, like on a real phone.
function showSong() {
  const file = `songs/${songs[song].toLowerCase().replaceAll(" ", "-")}.m4a`;
  const onCall = document.querySelector('[data-view="call"]:not([hidden]), [data-view="talking"]:not([hidden])');
  audio.volume = volume / 10;
  if (playing && !onCall) {
    if (audio.getAttribute("src") !== file) audio.src = file;
    audio.play().catch((error) => {
      if (error.name === "AbortError") return; // a newer press replaced this one
      playing = false;
      $("pocket").textContent = "This song could not play";
      showSong();
    });
  } else {
    audio.pause();
  }
  $("song").textContent = songs[song];
  $("play-text").textContent = playing ? "Pause" : "Play";
  $("play-icon").setAttribute("href", playing ? "#pause" : "#play");
}
// After the last song the first one starts again.
audio.addEventListener("ended", () => { skip(1); $("pocket").textContent = playingText(); showSong(); });

// Each action returns the view to open (none keeps it) and what the pocket phone then does.
const actions = {
  music: () => ["music", playingText()],
  play: () => { playing = !playing; return [, playingText()]; },
  next: () => { skip(1); return [, playingText()]; },
  previous: () => { skip(-1); return [, playingText()]; },
  louder: () => { volume = Math.min(10, volume + 1); return [, `Volume ${volume} of 10`]; },
  quieter: () => { volume = Math.max(0, volume - 1); return [, `Volume ${volume} of 10`]; },
  call: () => ["call", "Ringing: Asha"],
  answer: () => ["talking", "On a call with Asha"],
  reject: () => ["button", "Call rejected"],
  end: () => ["button", "Call ended"],
  message: () => ["message", "New message from Ravi"],
  replies: () => ["replies", "Waiting for your reply"],
  reply: (text) => ["button", `Sent to Ravi: ${text}`],
  close: () => ["button", playingText()],
};

document.querySelector(".demo").addEventListener("click", (event) => {
  const button = event.target.closest("[data-do]");
  if (!button) return;
  const [view, pocket] = actions[button.dataset.do](button.textContent.trim());

  $("pocket").textContent = pocket;
  if (view) views.forEach((v) => { v.hidden = v.dataset.view !== view; });
  showSong();
  if (!view) return;

  if (button.closest(".moments") || view === "music") {
    moments.forEach((m) => m.setAttribute("aria-pressed", m.dataset.do === button.dataset.do));
  }
  // The pressed button is now hidden, so keyboard users continue on the new card.
  if ($("handlebar").contains(button)) {
    const open = document.querySelector("[data-view]:not([hidden])");
    (open.matches("button") ? open : open.querySelector("button")).focus({ preventScroll: true });
  }
});

// The ride: Panaji to Miramar in Goa and back. Points are pixels on map.svg, evenly spaced along the road.
const route = [[1364,276],[1376,275],[1388,274],[1390,264],[1391,252],[1394,240],[1397,229],[1401,217],[1405,207],[1394,202],[1383,198],[1372,193],[1361,187],[1351,182],[1340,177],[1330,171],[1319,166],[1307,163],[1295,162],[1283,162],[1271,162],[1260,160],[1248,157],[1236,156],[1224,154],[1212,152],[1200,151],[1188,150],[1176,150],[1165,151],[1153,152],[1141,153],[1129,154],[1117,155],[1105,156],[1093,157],[1081,159],[1069,160],[1057,161],[1045,163],[1034,165],[1022,167],[1010,170],[998,172],[986,174],[975,176],[963,178],[951,180],[939,182],[927,184],[916,187],[904,190],[892,192],[881,196],[869,199],[858,202],[848,208],[839,217],[831,226],[823,234],[815,243],[807,252],[799,261],[791,270],[783,279],[775,288],[767,297],[760,306],[753,316],[747,326],[743,337],[740,349],[738,361],[735,373],[733,384],[730,396],[728,408],[725,419],[722,431],[719,443],[716,454],[712,465],[708,477],[705,488],[701,500],[698,511],[694,523],[690,534],[687,545],[683,557],[679,568],[675,579],[671,590],[663,600],[655,609],[648,618],[640,627],[632,636],[624,645],[616,654],[609,663],[601,673],[593,682],[585,691],[577,700],[569,709],[561,718],[554,727],[546,736],[538,745],[530,754],[522,763],[514,772],[506,781],[498,790],[491,799],[483,808],[475,817],[467,826],[459,835],[451,844],[443,853],[435,862],[428,871],[420,880],[412,889],[404,898],[396,907],[388,917],[381,926],[373,935],[365,944],[357,953],[349,962],[341,970],[333,979],[325,988],[317,997],[309,1006],[301,1015],[293,1024],[285,1033],[277,1042],[269,1051],[261,1060],[254,1069],[246,1078],[238,1088],[230,1097],[223,1106],[215,1115],[207,1124],[200,1134]];
const loop = [...route, ...route.slice().reverse()];
let angle = 0;
const frames = [...loop, loop[0]].map(([x, y], i) => {
  const [ax, ay] = loop.at((i - 1) % loop.length), [bx, by] = loop[(i + 1) % loop.length];
  const heading = Math.atan2(by - ay, bx - ax) * 180 / Math.PI + 90;
  angle += (((heading - angle) % 360) + 540) % 360 - 180; // turn the short way round
  return { road: { transform: `translate(${-x}px, ${-y}px)` }, bike: { transform: `rotate(${angle}deg)` } };
});
const timing = { duration: loop.length * 400, iterations: Infinity };
const ride = ["road", "bike"].map((id) => $(id).animate(frames.map((frame) => frame[id]), timing));

let moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
function showRide() {
  ride.forEach((part) => (moving ? part.play() : part.pause()));
  $("ride").textContent = moving ? "Stop the bike" : "Start the bike";
}
$("ride").addEventListener("click", () => { moving = !moving; showRide(); });
showRide();
