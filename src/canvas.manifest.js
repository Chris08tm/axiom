export const manifest = {
  screens: {
    scr_b5gvgj: { name: "Command Center", route: "/", position: { "x": 160, "y": 220 } },
    scr_31sgun: { name: "Pipeline", route: "/features", position: { "x": 160, "y": 2200 } }
  },
  sections: {
    sec_szy9gx: { name: "Command Center", x: 0, y: 0, width: 1520, height: 1180 },
    sec_oye9gj: { name: "Pipeline", x: 0, y: 1980, width: 1520, height: 1180 }
  },
  layers: [
  { kind: "section", id: "sec_szy9gx", children: [
    { kind: "screen", id: "scr_b5gvgj" }]
  },
  { kind: "section", id: "sec_oye9gj", children: [
    { kind: "screen", id: "scr_31sgun" }]
  }]

};