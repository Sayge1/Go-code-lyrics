// src/i18n.ts
// Go Code settings labels/options in the host's languages. The mod stays Folium 1, so these are
// plain FoliumLabel maps instead of folium.i18n; English + Russian are kept as before.

export type UiText = Record<string, string>;

export const uiText: Record<string, UiText> = {
  "Fill height in portrait": {
    "zh-CN": "竖屏填满高度",
    "zh-TW": "直式填滿高度",
    "in": "Isi tinggi dalam mode potret",
    "vi": "Lấp đầy chiều cao ở chế độ dọc"
  },
  "Uses the full height of tall surfaces. Turn off to apply Maximum visible rows in portrait.": {
    "zh-CN": "使用竖向画面的全部高度；关闭后在竖屏也套用「最大可见行数」。",
    "zh-TW": "使用直式畫面的全部高度；關閉後在直式也套用「最大可見行數」。",
    "in": "Memakai seluruh tinggi permukaan vertikal. Matikan untuk menerapkan Batas baris terlihat di mode potret.",
    "vi": "Dùng toàn bộ chiều cao của bề mặt dọc. Tắt để áp dụng Số dòng hiển thị tối đa ở chế độ dọc."
  },
  "Appearance": {
    "zh-CN": "外观",
    "zh-TW": "外觀",
    "in": "Tampilan",
    "vi": "Giao diện"
  },
  "Animation": {
    "zh-CN": "动画",
    "zh-TW": "動畫",
    "in": "Animasi",
    "vi": "Hiệu ứng động"
  },
  "Code generation": {
    "zh-CN": "代码生成",
    "zh-TW": "程式碼產生",
    "in": "Pembuatan kode",
    "vi": "Tạo mã"
  },
  "Effects": {
    "zh-CN": "效果",
    "zh-TW": "效果",
    "in": "Efek",
    "vi": "Hiệu ứng"
  },
  "Editor theme": {
    "zh-CN": "编辑器主题",
    "zh-TW": "編輯器主題",
    "in": "Tema editor",
    "vi": "Chủ đề trình soạn thảo"
  },
  "Transparent background": {
    "zh-CN": "透明背景",
    "zh-TW": "透明背景",
    "in": "Latar transparan",
    "vi": "Nền trong suốt"
  },
  "Font family": {
    "zh-CN": "字体",
    "zh-TW": "字型",
    "in": "Jenis font",
    "vi": "Phông chữ"
  },
  "Font size": {
    "zh-CN": "字号",
    "zh-TW": "字型大小",
    "in": "Ukuran font",
    "vi": "Cỡ chữ"
  },
  "Line height": {
    "zh-CN": "行高",
    "zh-TW": "行高",
    "in": "Tinggi baris",
    "vi": "Chiều cao dòng"
  },
  "Editor opacity": {
    "zh-CN": "编辑器不透明度",
    "zh-TW": "編輯器不透明度",
    "in": "Opasitas editor",
    "vi": "Độ mờ trình soạn thảo"
  },
  "Line numbers": {
    "zh-CN": "行号",
    "zh-TW": "行號",
    "in": "Nomor baris",
    "vi": "Số dòng"
  },
  "File tabs": {
    "zh-CN": "文件标签页",
    "zh-TW": "檔案分頁",
    "in": "Tab file",
    "vi": "Tab tệp"
  },
  "Breadcrumbs": {
    "zh-CN": "面包屑导航",
    "zh-TW": "麵包屑",
    "in": "Breadcrumb",
    "vi": "Thanh breadcrumb"
  },
  "Minimap": {
    "zh-CN": "缩略图",
    "zh-TW": "縮圖",
    "in": "Minimap",
    "vi": "Bản đồ thu nhỏ"
  },
  "Status bar": {
    "zh-CN": "状态栏",
    "zh-TW": "狀態列",
    "in": "Bilah status",
    "vi": "Thanh trạng thái"
  },
  "Typing smoothness": {
    "zh-CN": "打字平滑度",
    "zh-TW": "打字平滑度",
    "in": "Kehalusan pengetikan",
    "vi": "Độ mượt khi gõ"
  },
  "Cursor style": {
    "zh-CN": "光标样式",
    "zh-TW": "游標樣式",
    "in": "Gaya kursor",
    "vi": "Kiểu con trỏ"
  },
  "Cursor blinking": {
    "zh-CN": "光标闪烁",
    "zh-TW": "游標閃爍",
    "in": "Kedip kursor",
    "vi": "Nhấp nháy con trỏ"
  },
  "Scroll smoothing": {
    "zh-CN": "滚动平滑",
    "zh-TW": "平滑捲動",
    "in": "Kehalusan gulir",
    "vi": "Cuộn mượt"
  },
  "Camera zoom": {
    "zh-CN": "镜头缩放",
    "zh-TW": "鏡頭縮放",
    "in": "Zoom kamera",
    "vi": "Thu phóng camera"
  },
  "Active line": {
    "zh-CN": "当前行",
    "zh-TW": "目前行",
    "in": "Baris aktif",
    "vi": "Dòng hiện tại"
  },
  "Animation intensity": {
    "zh-CN": "动画强度",
    "zh-TW": "動畫強度",
    "in": "Intensitas animasi",
    "vi": "Cường độ hiệu ứng"
  },
  "Composition": {
    "zh-CN": "构图",
    "zh-TW": "構成",
    "in": "Komposisi",
    "vi": "Bố cục"
  },
  "Lyric language filter": {
    "zh-CN": "歌词语言过滤",
    "zh-TW": "歌詞語言篩選",
    "in": "Filter bahasa lirik",
    "vi": "Lọc ngôn ngữ lời bài hát"
  },
  "Hide lyric credits": {
    "zh-CN": "隐藏歌词署名",
    "zh-TW": "隱藏歌詞作者資訊",
    "in": "Sembunyikan kredit lirik",
    "vi": "Ẩn ghi công lời bài hát"
  },
  "Code density": {
    "zh-CN": "代码密度",
    "zh-TW": "程式碼密度",
    "in": "Kepadatan kode",
    "vi": "Mật độ mã"
  },
  "Template": {
    "zh-CN": "模板",
    "zh-TW": "範本",
    "in": "Templat",
    "vi": "Mẫu"
  },
  "Maximum visible rows": {
    "zh-CN": "最大可见行数",
    "zh-TW": "最大可見行數",
    "in": "Baris terlihat maksimum",
    "vi": "Số dòng hiển thị tối đa"
  },
  "Surrounding Go boilerplate": {
    "zh-CN": "周边 Go 样板代码",
    "zh-TW": "前後 Go 樣板程式碼",
    "in": "Boilerplate Go di sekitarnya",
    "vi": "Mã Go khung xung quanh"
  },
  "Cursor glow": {
    "zh-CN": "光标光晕",
    "zh-TW": "游標光暈",
    "in": "Pendar kursor",
    "vi": "Ánh sáng con trỏ"
  },
  "Visual effects preset": {
    "zh-CN": "视觉效果预设",
    "zh-TW": "視覺效果預設集",
    "in": "Preset efek visual",
    "vi": "Bộ hiệu ứng hình ảnh"
  },
  "Camera sway": {
    "zh-CN": "镜头晃动",
    "zh-TW": "鏡頭搖晃",
    "in": "Goyangan kamera",
    "vi": "Rung lắc camera"
  },
  "Lens and color grade": {
    "zh-CN": "镜头与调色",
    "zh-TW": "鏡頭與調色",
    "in": "Lensa dan gradasi warna",
    "vi": "Ống kính và chỉnh màu"
  },
  "Letter reveal effects": {
    "zh-CN": "逐字显现效果",
    "zh-TW": "字母顯現效果",
    "in": "Efek kemunculan huruf",
    "vi": "Hiệu ứng hiện chữ"
  },
  "Matching brackets": {
    "zh-CN": "括号匹配",
    "zh-TW": "括號配對",
    "in": "Kurung berpasangan",
    "vi": "Cặp ngoặc khớp"
  },
  "Glitch transitions": {
    "zh-CN": "故障转场",
    "zh-TW": "故障轉場",
    "in": "Transisi glitch",
    "vi": "Chuyển cảnh nhiễu"
  },
  "Autocomplete suggestions": {
    "zh-CN": "自动补全建议",
    "zh-TW": "自動完成建議",
    "in": "Saran pelengkapan otomatis",
    "vi": "Gợi ý tự động hoàn thành"
  },
  "Decorative diagnostics": {
    "zh-CN": "装饰性诊断信息",
    "zh-TW": "裝飾性診斷訊息",
    "in": "Diagnostik dekoratif",
    "vi": "Cảnh báo lỗi trang trí"
  },
  "Background lighting": {
    "zh-CN": "背景光照",
    "zh-TW": "背景光線",
    "in": "Pencahayaan latar",
    "vi": "Ánh sáng nền"
  },
  "Terminal on wide shots": {
    "zh-CN": "远景中的终端",
    "zh-TW": "遠景鏡頭顯示終端機",
    "in": "Terminal pada bidikan lebar",
    "vi": "Terminal ở cảnh rộng"
  },
  "Use the visualizer setting": {
    "zh-CN": "沿用可视化设置",
    "zh-TW": "沿用視覺化工具設定",
    "in": "Gunakan pengaturan visualizer",
    "vi": "Dùng cài đặt của visualizer"
  },
  "Auto · hide likely translation lines": {
    "zh-CN": "自动 · 隐藏疑似翻译行",
    "zh-TW": "自動 · 隱藏可能是翻譯的行",
    "in": "Otomatis · sembunyikan baris yang kemungkinan terjemahan",
    "vi": "Tự động · ẩn các dòng có thể là bản dịch"
  },
  "Keep unmarked lines": {
    "zh-CN": "保留未标记行",
    "zh-TW": "保留未標記的行",
    "in": "Pertahankan baris tanpa tanda",
    "vi": "Giữ các dòng không đánh dấu"
  },
  "Hide Chinese, Japanese and Korean lines": {
    "zh-CN": "隐藏中日韩文行",
    "zh-TW": "隱藏中日韓文字行",
    "in": "Sembunyikan baris Tionghoa, Jepang, dan Korea",
    "vi": "Ẩn các dòng tiếng Trung, Nhật và Hàn"
  },
  "Code Dark": {
    "zh-CN": "Code Dark",
    "zh-TW": "Code Dark",
    "in": "Code Dark",
    "vi": "Code Dark"
  },
  "Reference Olive": {
    "zh-CN": "Reference Olive",
    "zh-TW": "Reference Olive",
    "in": "Reference Olive",
    "vi": "Reference Olive"
  },
  "Tokyo Night": {
    "zh-CN": "Tokyo Night",
    "zh-TW": "Tokyo Night",
    "in": "Tokyo Night",
    "vi": "Tokyo Night"
  },
  "JetBrains Mono": {
    "zh-CN": "JetBrains Mono",
    "zh-TW": "JetBrains Mono",
    "in": "JetBrains Mono",
    "vi": "JetBrains Mono"
  },
  "System monospace": {
    "zh-CN": "系统等宽字体",
    "zh-TW": "系統等寬字型",
    "in": "Monospace sistem",
    "vi": "Monospace hệ thống"
  },
  "Bar": {
    "zh-CN": "竖线",
    "zh-TW": "條狀",
    "in": "Batang",
    "vi": "Thanh"
  },
  "Block": {
    "zh-CN": "方块",
    "zh-TW": "方塊",
    "in": "Blok",
    "vi": "Khối"
  },
  "Underline": {
    "zh-CN": "下划线",
    "zh-TW": "底線",
    "in": "Garis bawah",
    "vi": "Gạch chân"
  },
  "Creative": {
    "zh-CN": "创意",
    "zh-TW": "創意",
    "in": "Kreatif",
    "vi": "Sáng tạo"
  },
  "Literal": {
    "zh-CN": "写实",
    "zh-TW": "寫實",
    "in": "Literal",
    "vi": "Nguyên văn"
  },
  "Compact": {
    "zh-CN": "紧凑",
    "zh-TW": "緊湊",
    "in": "Rapat",
    "vi": "Gọn"
  },
  "Medium": {
    "zh-CN": "适中",
    "zh-TW": "中等",
    "in": "Sedang",
    "vi": "Trung bình"
  },
  "Spacious": {
    "zh-CN": "宽松",
    "zh-TW": "寬鬆",
    "in": "Lapang",
    "vi": "Rộng rãi"
  },
  "Auto": {
    "zh-CN": "自动",
    "zh-TW": "自動",
    "in": "Otomatis",
    "vi": "Tự động"
  },
  "State and collections": {
    "zh-CN": "状态与集合",
    "zh-TW": "狀態與集合",
    "in": "State dan koleksi",
    "vi": "Trạng thái và tập hợp"
  },
  "Selectors and calls": {
    "zh-CN": "选择器与调用",
    "zh-TW": "選擇器與呼叫",
    "in": "Selektor dan pemanggilan",
    "vi": "Bộ chọn và lệnh gọi"
  },
  "Control flow": {
    "zh-CN": "控制流",
    "zh-TW": "控制流程",
    "in": "Alur kendali",
    "vi": "Luồng điều khiển"
  },
  "Switch and channels": {
    "zh-CN": "switch 与通道",
    "zh-TW": "switch 與 channel",
    "in": "Switch dan channel",
    "vi": "Switch và channel"
  },
  "Map entries": {
    "zh-CN": "map 条目",
    "zh-TW": "map 項目",
    "in": "Entri map",
    "vi": "Mục trong map"
  },
  "Cinematic": {
    "zh-CN": "电影感",
    "zh-TW": "電影感",
    "in": "Sinematik",
    "vi": "Điện ảnh"
  },
  "Impact": {
    "zh-CN": "冲击",
    "zh-TW": "衝擊",
    "in": "Impak",
    "vi": "Mạnh"
  },
  "Off": {
    "zh-CN": "关闭",
    "zh-TW": "關閉",
    "in": "Nonaktif",
    "vi": "Tắt"
  },
  "Lyrics language": {
    "zh-CN": "歌词语言",
    "zh-TW": "歌詞語言",
    "in": "Bahasa lirik",
    "vi": "Ngôn ngữ lời bài hát"
  },
  "Go Code": {
    "zh-CN": "Go Code",
    "zh-TW": "Go Code",
    "in": "Go Code",
    "vi": "Go Code"
  }
};

/** A label for the host: English, Russian, plus every language the host UI supports. */
export const tr = (en: string, ru?: string): Record<string, string | undefined> => ({
    en,
    ...(ru === undefined ? {} : { ru }),
    ...(uiText[en] ?? {}),
});
