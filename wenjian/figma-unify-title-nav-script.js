// Run via Figma MCP use_figma — fileKey ZP8sOa0ggL3aIKSoJeBXD2

const TARGET_FAMILY = "Plus Jakarta Sans";
const NAV_LABELS = new Set(["首页", "匹配", "约见", "人脉", "我的"]);
const INDIGO = { r: 27 / 255, g: 21 / 255, b: 77 / 255 };
const MAGENTA = { r: 242 / 255, g: 5 / 255, b: 159 / 255 };

const DEFAULT_SPECS = {
  title: { fontSize: 18, style: "SemiBold", color: INDIGO, setText: true },
  navInactive: { fontSize: 10, style: "Medium", color: INDIGO, setText: false },
  navActive: { fontSize: 10, style: "SemiBold", color: MAGENTA, setText: false },
};

async function ensureFonts(styles) {
  const loaded = [];
  const failed = [];
  for (const style of [...new Set(styles)]) {
    try {
      await figma.loadFontAsync({ family: TARGET_FAMILY, style });
      loaded.push(style);
    } catch (e) {
      failed.push({ style, message: String(e) });
    }
  }
  return { loaded, failed };
}

function solidFill(color) {
  return [{ type: "SOLID", color: { r: color.r, g: color.g, b: color.b } }];
}

function isTopLevelMobileFrame(node) {
  return (
    node.type === "FRAME" &&
    Math.round(node.width) === 390 &&
    node.parent?.type === "PAGE"
  );
}

function getRelativeBounds(node, frame) {
  let x = node.x;
  let y = node.y;
  let p = node.parent;
  while (p && p.id !== frame.id) {
    x += p.x;
    y += p.y;
    p = p.parent;
  }
  const h = typeof node.height === "number" ? node.height : 16;
  return { x, y, bottom: y + h };
}

function getActiveTab(frameName) {
  if (/我的页面|名片编辑|我的资料|防打扰|通知授权|活动记录|参会足迹/.test(frameName))
    return "我的";
  if (/人脉|crm|联系人|扫码|名片详情|轻量聊天|跟进提醒|电子名片|活动详情|企业数据|主办方|资料发送|任务卡片|人脉详情/.test(frameName))
    return "人脉";
  if (/约见|会面|见面|碰面|破冰|相认|改期|收件箱|线下约见|找人模式|额度用尽|约见卡|约见详情/.test(frameName))
    return "约见";
  if (/匹配|雷达|画像确认|登录|入驻|邀请码|极简入驻/.test(frameName)) return "匹配";
  if (/首页|dashboard|看板|活动选择|活动切换|空状态/.test(frameName)) return "首页";
  return "首页";
}

function isInBottomNavBar(node, frame) {
  let p = node.parent;
  while (p && p.id !== frame.id) {
    const n = p.name || "";
    if (
      /BottomNavBar|Bottom Navigation Bar|^Nav\b|Nav -/.test(n) &&
      !/Header|TopAppBar|CRM Tabs|Sub-navigation|Main Navigation Tab|Top Navigation/.test(n)
    ) {
      return true;
    }
    p = p.parent;
  }
  const { bottom } = getRelativeBounds(node, frame);
  return bottom > frame.height - 96;
}

function isInTopHeader(node, frame) {
  let p = node.parent;
  while (p && p.id !== frame.id) {
    const n = p.name || "";
    if (
      /Header - TopAppBar|Header Section|Header - Top Navigation|TopAppBar|Top Navigation/.test(n)
    ) {
      return true;
    }
    p = p.parent;
  }
  const { y } = getRelativeBounds(node, frame);
  return y < 72;
}

function isTitleBarAppTitle(node, frame) {
  if (node.type !== "TEXT") return false;
  const text = node.characters.trim();
  if (text !== "和拍 Pro" && !/^和拍\s*Pro$/i.test(text)) return false;
  if (text.includes("欢迎")) return false;
  if (!isInTopHeader(node, frame)) return false;

  const heading = node.parent;
  if (heading?.name === "Heading 1") return true;
  if (isInTopHeader(node, frame)) return true;
  return false;
}

function collectTexts(root, out = []) {
  if (root.type === "TEXT") out.push(root);
  if ("children" in root) {
    for (const c of root.children) collectTexts(c, out);
  }
  return out;
}

function pickSpecsFromReference(refFrame) {
  const specs = JSON.parse(JSON.stringify(DEFAULT_SPECS));
  if (!refFrame) return specs;

  const texts = collectTexts(refFrame);
  const titleNode = texts.find((t) => t.characters.trim() === "和拍 Pro");
  const activeNav = texts.find((t) => t.characters.trim() === "人脉");
  const inactiveNav = texts.find((t) => t.characters.trim() === "首页");

  if (titleNode) {
    specs.title.fontSize = titleNode.fontSize || specs.title.fontSize;
    if (titleNode.fontName?.family?.includes("Jakarta"))
      specs.title.style = titleNode.fontName.style || specs.title.style;
    const f = titleNode.fills;
    if (Array.isArray(f) && f[0]?.type === "SOLID") specs.title.color = f[0].color;
  }
  if (inactiveNav) {
    specs.navInactive.fontSize = inactiveNav.fontSize || specs.navInactive.fontSize;
    if (inactiveNav.fontName?.family?.includes("Jakarta"))
      specs.navInactive.style = inactiveNav.fontName.style || specs.navInactive.style;
    const f = inactiveNav.fills;
    if (Array.isArray(f) && f[0]?.type === "SOLID") specs.navInactive.color = f[0].color;
  }
  if (activeNav) {
    specs.navActive.fontSize = activeNav.fontSize || specs.navActive.fontSize;
    if (activeNav.fontName?.family?.includes("Jakarta"))
      specs.navActive.style = activeNav.fontName.style || specs.navActive.style;
    const f = activeNav.fills;
    if (Array.isArray(f) && f[0]?.type === "SOLID") specs.navActive.color = f[0].color;
  }
  return specs;
}

async function applyTextStyle(node, spec) {
  const segments = node.getStyledTextSegments(["fontName"]);
  for (const seg of segments) {
    try {
      await figma.loadFontAsync(seg.fontName);
    } catch (_) {}
  }

  let style = spec.style;
  try {
    await figma.loadFontAsync({ family: TARGET_FAMILY, style });
  } catch (_) {
    style = "Regular";
    await figma.loadFontAsync({ family: TARGET_FAMILY, style });
  }

  if (spec.setText) node.characters = "和拍 Pro";
  node.fontName = { family: TARGET_FAMILY, style };
  node.fontSize = spec.fontSize;
  node.fills = solidFill(spec.color);
}

const page = figma.root.children.find((p) => p.name === "Page 1");
if (!page) return { error: "Page 1 not found" };
await figma.setCurrentPageAsync(page);

const fontLoad = await ensureFonts(["Regular", "Medium", "SemiBold"]);

const refFrame = page.children.find(
  (n) => n.type === "FRAME" && n.name.includes("全部联系人")
);
const specs = pickSpecsFromReference(refFrame);

const frames = page.children.filter((n) => {
  if (!isTopLevelMobileFrame(n)) return false;
  return !(n.name || "").toLowerCase().includes("mermaid");
});

const mutatedNodeIds = [];
let titleUpdated = 0;
let navUpdated = 0;
const frameStats = [];
const errors = [];

for (const frame of frames) {
  const activeTab = getActiveTab(frame.name);
  let frameTitle = 0;
  let frameNav = 0;
  const texts = collectTexts(frame);

  for (const node of texts) {
    try {
      const label = node.characters.trim();
      if (isTitleBarAppTitle(node, frame)) {
        await applyTextStyle(node, specs.title);
        mutatedNodeIds.push(node.id);
        titleUpdated++;
        frameTitle++;
        continue;
      }
      if (NAV_LABELS.has(label) && isInBottomNavBar(node, frame)) {
        const spec = label === activeTab ? specs.navActive : specs.navInactive;
        await applyTextStyle(node, spec);
        mutatedNodeIds.push(node.id);
        navUpdated++;
        frameNav++;
      }
    } catch (e) {
      errors.push({
        frame: frame.name,
        id: node.id,
        text: node.characters.slice(0, 20),
        message: String(e),
      });
    }
  }

  frameStats.push({ name: frame.name, activeTab, title: frameTitle, nav: frameNav });
}

function colorHex(c) {
  return `#${[c.r, c.g, c.b]
    .map((v) => Math.round(v * 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

return {
  framesProcessed: frames.length,
  titleNodesUpdated: titleUpdated,
  navNodesUpdated: navUpdated,
  canonicalSpecs: {
    title: {
      family: TARGET_FAMILY,
      style: specs.title.style,
      fontSize: specs.title.fontSize,
      color: colorHex(specs.title.color),
      text: "和拍 Pro",
    },
    navInactive: {
      family: TARGET_FAMILY,
      style: specs.navInactive.style,
      fontSize: specs.navInactive.fontSize,
      color: colorHex(specs.navInactive.color),
    },
    navActive: {
      family: TARGET_FAMILY,
      style: specs.navActive.style,
      fontSize: specs.navActive.fontSize,
      color: colorHex(specs.navActive.color),
    },
  },
  referenceFrame: refFrame ? refFrame.name : null,
  fontLoad,
  errors: errors.slice(0, 30),
  frameStats,
  mutatedNodeIds: mutatedNodeIds.slice(0, 100),
};
