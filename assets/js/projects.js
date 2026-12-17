/* Project library. Add a new film by copying one entry.
   Files: assets/video/<id>.mp4 (full), assets/video/loop/<id>.mp4 (short muted loop),
   assets/video/poster/<id>.webp (still). Shape: "port" (9:16), "land" (16:9), "wide", "cine". */
window.KINORA_PROJECTS = [
  {
    id: "ivory", title: "Ivory", type: "Bridal film", cat: "wedding", shape: "port",
    ratio: "9:16 vertical", dur: "0:52", hero: true, caption: "Bridal film",
    role: "Edit, grade, restoration",
    blurb: "A slow, luminous bridal portrait cut to breath and lace. Graded for soft ivory tones and rebuilt from a compressed phone copy into crisp full HD."
  },
  {
    id: "nightshift", title: "Night Shift", type: "City film", cat: "cinematic", shape: "wide",
    ratio: "16:9 widescreen", dur: "0:22", hero: true, caption: "City after dark",
    role: "Edit, sound design, grade",
    blurb: "New York from the subway up. Fisheye trains, Times Square glow and a skyline at blue hour, stitched together with whip transitions and a warm film look."
  },
  {
    id: "reception", title: "Golden Reception", type: "Event recap", cat: "event", shape: "port",
    ratio: "9:16 vertical", dur: "1:06", hero: true, caption: "Reception night",
    role: "Recap edit, restoration, audio",
    blurb: "Chandeliers, haze and a dance floor that never emptied. Restored from a heavily compressed 360p file and cut to the beat of the night."
  },
  {
    id: "desk", title: "Desk to Screen", type: "Creator promo", cat: "social", shape: "port",
    ratio: "9:16 vertical", dur: "0:11", hero: true, caption: "Creator promo",
    role: "Motion edit, compositing",
    blurb: "A memory card becomes a floating interface. A tight social promo built on tracked screens, clean UI motion and snappy pacing."
  },
  {
    id: "editroom", title: "The Edit Room", type: "Edit breakdown", cat: "edit", shape: "land",
    ratio: "16:9 widescreen", dur: "1:06", caption: "Edit breakdown",
    role: "Edit, motion design",
    blurb: "A love letter to the craft. Timelines, effects panels and film references layered into a fast, punchy breakdown of how an edit comes alive."
  },
  {
    id: "saltconcrete", title: "Salt and Concrete", type: "Travel film", cat: "cinematic", shape: "land",
    ratio: "16:9 widescreen", dur: "0:08", hero: true, caption: "Coastal travel",
    role: "Edit, grade",
    blurb: "Coastlines, rooftops and a helicopter over open water. A short travel piece with a teal and amber grade that feels like late afternoon."
  },
  {
    id: "subway", title: "Subway Diaries", type: "City short", cat: "cinematic", shape: "land",
    ratio: "16:9 widescreen", dur: "0:12", hero: true, caption: "Subway diaries",
    role: "Edit, grade",
    blurb: "Lens flares, passing trains and paper burn transitions. A moody city short paced like a train arriving."
  },
  {
    id: "headspace", title: "Head Space", type: "Music promo", cat: "music", shape: "land",
    ratio: "16:9 widescreen", dur: "0:09", caption: "Music promo",
    role: "Edit, compositing",
    blurb: "Cutout portraits, stars and bold red. A playful music promo with stop motion energy and graphic typography."
  },
  {
    id: "upsidedown", title: "Upside Down", type: "Trailer recut", cat: "edit", shape: "cine",
    ratio: "2.39:1 scope", dur: "0:30", caption: "Trailer recut",
    role: "Trailer edit, sound, grade",
    blurb: "A tension first trailer recut in anamorphic scope: fire, storms and silence, timed to a rising score."
  }
];
