// Each chat has its own default wallpaper (a softened period photo). The reader can switch
// wallpapers off for every chat; the choice is remembered on this device.
const KEY = "lastseen:wallpaper";

export function wallpaperOn(): boolean {
  return localStorage.getItem(KEY) !== "off";
}

export function setWallpaperOn(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
}
