import type {
  CatHoodFrameContract,
  PixelAssetManifest,
} from "./presentation";

export const SPRITE_CELL_SIZE = 32 as const;
export const CAPTURE_FRAME_ORDER = [1, 2, 3, 4] as const;
export const PIXEL_ASSET_SCALE_ORDER = [1, 2] as const;
export const CHASE_BACKGROUND_TILE_SIZE = 192 as const;
export const CAT_HOOD_SOURCE_WIDTH = 384 as const;
export const CAT_HOOD_VARIANT_ORDER = [
  "standard",
  "tall",
  "result",
] as const;
export const CAT_HOOD_GEOMETRY = {
  standard: {
    slice: { top: 124, right: 72, bottom: 48, left: 76 },
    outset: { top: 124, right: 72, bottom: 48, left: 76 },
    contentInset: { top: 32, right: 0, bottom: 0, left: 0 },
  },
  tall: {
    slice: { top: 124, right: 72, bottom: 52, left: 80 },
    outset: { top: 124, right: 72, bottom: 52, left: 80 },
    contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
  },
  result: {
    slice: { top: 124, right: 72, bottom: 48, left: 80 },
    outset: { top: 124, right: 72, bottom: 48, left: 80 },
    contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
  },
} as const;

export const PIXEL_ASSET_MANIFEST = {
  version: 3,
  tileSize: 32,
  actorSize: 24,
  directions: ["up", "right", "down", "left"],
  frames: ["idle", "stepA", "stepB"],
  backgrounds: {
    chase: {
      path: "/assets/pixel/backgrounds/chase-pattern.png",
      width: CHASE_BACKGROUND_TILE_SIZE,
      height: CHASE_BACKGROUND_TILE_SIZE,
      figmaNodeId: "220:22583",
      sha256:
        "e1194a645e0fe00a54efea7c5ce05e0c7e5384d89ec0daf4e282cba44ec10ea6",
      repeat: "repeat",
      logicalScales: PIXEL_ASSET_SCALE_ORDER,
    },
  },
  decorations: {
    catHood: {
      standard: {
        kind: "nine-slice",
        path: "/assets/pixel/decorations/cat-hood-standard.png",
        width: CAT_HOOD_SOURCE_WIDTH,
        height: 468,
        figmaNodeId: "306:17888",
        sha256:
          "b415680f9febadb6afa0769147e81755d4bc146a9243a266bfe696103de8b659",
        encodedSha256:
          "3785ccf2702fa41c84a351fba77dceee537fdce32ec78582449790d04c063447",
        ...CAT_HOOD_GEOMETRY.standard,
        logicalScales: PIXEL_ASSET_SCALE_ORDER,
      },
      tall: {
        kind: "nine-slice",
        path: "/assets/pixel/decorations/cat-hood-tall.png",
        width: CAT_HOOD_SOURCE_WIDTH,
        height: 800,
        figmaNodeId: "310:17888",
        sha256:
          "ab09260aefeb6bb6a2cd61c3dc1fe6254b8a2d5f98ffd24541c22b931819e168",
        encodedSha256:
          "bc81da18a14f81747f7b7549db18d0c46773f6394752f8d541dc6cb0eefd9969",
        ...CAT_HOOD_GEOMETRY.tall,
        logicalScales: PIXEL_ASSET_SCALE_ORDER,
      },
      result: {
        kind: "nine-slice",
        path: "/assets/pixel/decorations/cat-hood-result.png",
        width: CAT_HOOD_SOURCE_WIDTH,
        height: 520,
        figmaNodeId: "311:17886",
        sha256:
          "060ef8629ed9e2b0a80754586aa6e9e2251739e03afb9614e793047838fd0208",
        encodedSha256:
          "d7583b878bbaae17105712108361e3ef1b56db9430570fe65a7e56cc24e205d4",
        ...CAT_HOOD_GEOMETRY.result,
        logicalScales: PIXEL_ASSET_SCALE_ORDER,
      },
    },
  },
  actors: {
    cat: {
      path: "/assets/pixel/actors/cat.png",
      width: 96,
      height: 128,
      figmaNodeId: "26:77",
      sha256:
        "e9fcd73f07b0d7c20f03fe19fddd2ab3d629bf905c65064d847d226d7ce64246",
    },
    mouse: {
      path: "/assets/pixel/actors/mouse.png",
      width: 96,
      height: 128,
      figmaNodeId: "30:1257",
      sha256:
        "351635207d070f5b0d9e0ec932d4c92ed90f7782fd86c60794d8a4a788a92c01",
    },
  },
  favicon: {
    path: "/assets/pixel/icons/favicon.png",
    width: 32,
    height: 32,
    figmaNodeId: "25:262",
    sha256:
      "5836635de070a00ab7be790c7d7af97b01434dd53d9ad3c9bba19e5e533d027f",
  },
  capture: {
    path: "/assets/pixel/actors/capture.png",
    width: 128,
    height: 32,
    figmaNodeId: "34:1830",
    sha256:
      "3d151e99e956e72a62ac23f0f0e1a40168afea32521edff84bcb54040db1c65e",
  },
  tiles: {
    floor: {
      path: "/assets/pixel/tiles/floor.png",
      width: 32,
      height: 32,
      figmaNodeId: "19:53",
      sha256:
        "16028536de2daf649f95de2d0ad9e476231998f8a1726f04eea4a81fc095ef62",
    },
    wall: {
      path: "/assets/pixel/tiles/wall.png",
      width: 32,
      height: 32,
      figmaNodeId: "19:62",
      sha256:
        "aa96ffb971306a879e212dc7aa68d6760ab85c9ac3892acc45a908e016afc94f",
    },
    obstacle: {
      path: "/assets/pixel/tiles/obstacle.png",
      width: 32,
      height: 32,
      figmaNodeId: "19:70",
      sha256:
        "07960146ada3eb90ea349e7853b13a3de9d44d4a5d0327ab67a93e098583d818",
    },
  },
  effects: {
    scrim: {
      path: "/assets/pixel/effects/scrim.png",
      width: 4,
      height: 4,
      figmaNodeId: "40:2000",
      sha256:
        "6cbd3bc6cfeb09538377b328c7deb7d19c04b73b79f411c6f637d8ee3fabf056",
    },
  },
  icons: {
    undo: {
      path: "/assets/pixel/icons/undo.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:2",
      sha256:
        "832a208dd6e532a9fa564167d3267bd7c603df53005f6768d0c9689e94e16e78",
    },
    restart: {
      path: "/assets/pixel/icons/restart.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:9",
      sha256:
        "1c7b407094c22ebf4325d3793de4039b0f0b426c39a7e802de908777ecf27002",
    },
    help: {
      path: "/assets/pixel/icons/help.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:17",
      sha256:
        "117dd0dd7b658218929aa108da75624ffc25a1ba5f91964914116d18ec19792f",
    },
    close: {
      path: "/assets/pixel/icons/close.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:24",
      sha256:
        "af2edf7494102ab28dd9c7fb88b82afb501c2b772c62a44aa55432b4a2e9d660",
    },
    up: {
      path: "/assets/pixel/icons/up.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:37",
      sha256:
        "4159608ff3f235c28fe9f8117ca0067bab12fe5b07cdb97b9d8e7797163a8b95",
    },
    right: {
      path: "/assets/pixel/icons/right.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:42",
      sha256:
        "3e649899f6fba5e122a7a3e12017db0053fa2f58aae470cfb0cbb853b57f2a51",
    },
    down: {
      path: "/assets/pixel/icons/down.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:49",
      sha256:
        "05b00c1dc386df69e2b163918e6a1607d5e7aef6295aa5364028e07a3703518f",
    },
    left: {
      path: "/assets/pixel/icons/left.png",
      width: 16,
      height: 16,
      figmaNodeId: "14:54",
      sha256:
        "013bfee08e5c66a21b66e2050019df5ab6559f9c0bdba53d9aea815e3ef0056d",
    },
  },
  headings: {
    title: {
      path: "/assets/pixel/headings/title.png",
      width: 209,
      height: 16,
      figmaNodeId: "45:2046",
      sha256:
        "d1411c8e6192f127734094decb0065e5c9aab9db204219527baaeafdc1c75768",
    },
    "stage-select": {
      path: "/assets/pixel/headings/stage-select.png",
      width: 135,
      height: 16,
      figmaNodeId: "45:2354",
      sha256:
        "fd73083755f1ff37bcd4e3c4586285a29ba4e9ec03f33c7ca407c40f75fcc56a",
    },
    help: {
      path: "/assets/pixel/headings/help.png",
      width: 83,
      height: 16,
      figmaNodeId: "45:2546",
      sha256:
        "9ccc7545ffd337dc79e5a248b0aefd755af8a02271f16eb722f27c7209734d9e",
    },
    "stage-clear": {
      path: "/assets/pixel/headings/stage-clear.png",
      width: 117,
      height: 16,
      figmaNodeId: "45:2704",
      sha256:
        "6dd019399351d0e60a925633d174d19926ebc471dfc3229b5c6ba3b24a573470",
    },
    "game-clear": {
      path: "/assets/pixel/headings/game-clear.png",
      width: 100,
      height: 16,
      figmaNodeId: "45:2843",
      sha256:
        "b294081d99ded76446b0ec283f8823bd385e3d25fbd7b8e1613348e8ed1caebc",
    },
  },
} as const satisfies PixelAssetManifest;

export const CAT_HOOD_FRAME_CONTRACT = {
  figmaComponentSetNodeId: "312:17877",
  sourceWidth: CAT_HOOD_SOURCE_WIDTH,
  variantNodeIds: {
    standard: "306:17888",
    tall: "310:17888",
    result: "311:17886",
  },
  application: {
    title: "standard",
    loading: "standard",
    stageSelect: "tall",
    gameClear: "tall",
    stageClear: "result",
  },
  renderMode: "single-layer-nine-slice",
  variants: CAT_HOOD_VARIANT_ORDER,
  scales: PIXEL_ASSET_SCALE_ORDER,
  assets: PIXEL_ASSET_MANIFEST.decorations.catHood,
} as const satisfies CatHoodFrameContract;
