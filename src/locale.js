// Source text, Traditional Chinese, English. Only translate interface strings.
const messages={
 "面包板工坊": ["麵包板工坊","Breadboard Studio"],
 "新建": ["新增","New"],
 "打开": ["開啟","Open"],
 "保存": ["儲存","Save"],
 "导出": ["匯出","Export"],
 "元件库": ["元件庫","Parts library"],
 "元件清单": ["元件清單","Parts list"],
 "操作指南": ["操作指南","Help"],
 "界面语言": ["介面語言","Language"],
 "新建或载入示例": ["新增或載入範例","New drawing or example"],
 "打开工程或本工具导出的 SVG": ["開啟專案或用本工具匯出的 SVG","Open a project or a Studio SVG"],
 "保存工程  ⌘S / Ctrl+S": ["儲存專案  ⌘S / Ctrl+S","Save project  ⌘S / Ctrl+S"],
 "收起面板": ["收合面板","Close panel"],
 "搜索元件": ["搜尋元件","Search parts"],
 "编辑画布": ["編輯畫布","Drawing canvas"],
 "面包板电路图": ["麵包板電路圖","Breadboard diagram"],
 "快捷键与绘图说明": ["快速鍵與繪圖說明","Keyboard shortcuts and drawing help"],
 "跳线": ["跳線","Jumper wire"],
 "电阻": ["電阻","Resistor"],
 "发光二极管": ["發光二極體","LED"],
 "整流二极管": ["整流二極體","Rectifier diode"],
 "信号二极管": ["訊號二極體","Signal diode"],
 "热敏电阻": ["熱敏電阻","Thermistor"],
 "陶瓷电容": ["陶瓷電容","Ceramic capacitor"],
 "电解电容": ["電解電容","Electrolytic capacitor"],
 "集成电路": ["積體電路","Integrated circuit"],
 "三极管": ["電晶體","Transistor"],
 "轻触按钮": ["輕觸按鈕","Pushbutton"],
 "电位器": ["可變電阻","Trimmer"],
 "滑动开关": ["滑動開關","Slide switch"],
 "继电器": ["繼電器","Relay"],
 "扬声器": ["揚聲器","Speaker"],
 "光敏电阻": ["光敏電阻","Photoresistor"],
 "稳压器": ["穩壓器","Voltage regulator"],
 "数码管": ["七段顯示器","7-segment display"],
 "文字标注": ["文字標註","Text label"],
 "红色": ["紅色","Red"],
 "蓝色": ["藍色","Blue"],
 "绿色": ["綠色","Green"],
 "黄色": ["黃色","Yellow"],
 "橙色": ["橙色","Orange"],
 "紫色": ["紫色","Purple"],
 "黑色": ["黑色","Black"],
 "白色": ["白色","White"],
 "棕色": ["棕色","Brown"],
 "左＋": ["左＋","L+"],
 "左−": ["左−","L−"],
 "右＋": ["右＋","R+"],
 "右−": ["右−","R−"],
 "未命名电路": ["未命名電路","Untitled circuit"],
 "555 双灯交替闪烁": ["555 雙燈交替閃爍","555 LED flasher"],
 "双管交替闪光": ["雙電晶體交替閃光","Two-transistor flasher"],
 "按钮点亮 LED": ["按鈕點亮 LED","Pushbutton LED"],
 "标注": ["標註","Label"],
 "请选择本工具保存的工程或 SVG 文件": ["請選擇本工具儲存的專案或 SVG 檔案","Choose a Studio project or SVG file."],
 "工程的孔位、元件或参数不合法，当前图纸未改变": ["孔位、元件或參數無效，已保留目前的圖紙","Invalid holes, parts or settings. Your drawing is unchanged."],
 "选择与移动 (V)": ["選取與移動 (V)","Select and move (V)"],
 "平移画布 (H 或按住空格)": ["平移畫布 (H 或按住空白鍵)","Pan (H or hold Space)"],
 "绘制跳线 (W)": ["繪製跳線 (W)","Wire (W)"],
 "文字标注 (T)": ["文字標註 (T)","Text label (T)"],
 "撤销 (⌘Z)": ["復原 (⌘Z)","Undo (⌘Z)"],
 "重做 (⇧⌘Z)": ["重做 (⇧⌘Z)","Redo (⇧⌘Z)"],
 "旋转 (R)": ["旋轉 (R)","Rotate (R)"],
 "复制 (⌘D)": ["複製 (⌘D)","Duplicate (⌘D)"],
 "删除 (Delete)": ["刪除 (Delete)","Delete (Delete)"],
 "缩小 (-)": ["縮小 (-)","Zoom out (-)"],
 "适合窗口 (0)": ["符合視窗 (0)","Fit to window (0)"],
 "放大 (+)": ["放大 (+)","Zoom in (+)"],
 "图纸设置": ["圖紙設定","Drawing settings"],
 "常用元件": ["常用元件","Common parts"],
 "开关与调节": ["開關與調節","Switches and controls"],
 "其他元件": ["其他元件","Other parts"],
 "点击或拖到画布": ["點選或拖到畫布","Click or drag onto the board"],
 "没有匹配的元件": ["找不到相符的元件","No matching parts"],
 "接线图": ["接線圖","Wiring"],
 "透视图": ["透視圖","X-ray"],
 "取值图": ["取值圖","Values"],
 "本机草稿": ["本機草稿","Local draft"],
 "请保存工程": ["請儲存專案","Save your project"],
 "此浏览器内的自动草稿。更换设备或移动工具文件前，请保存工程。": ["草稿只保存在此瀏覽器。更換裝置或移動工具檔案前，請先儲存專案。","Drafts stay in this browser. Save your project before switching devices or moving the app."],
 "拖入元件，或选中元件后点击孔位放置": ["拖入元件，或選取元件後點選孔位放置","Drag a part onto the board or select it and click a hole."],
 "拖动画布平移，滚轮缩放，按 0 适合窗口": ["拖曳畫布平移，滾輪縮放，按 0 符合視窗","Drag to pan, scroll to zoom, or press 0 to fit."],
 "点击终点完成跳线，Shift 加折点，Esc 取消": ["點選終點完成跳線，Shift 加轉折點，Esc 取消","Click to finish. Shift-click to bend. Esc cancels."],
 "依次点击两个孔位接线，也可以从起点拖到终点": ["依序點選兩個孔位接線，也可以從起點拖到終點","Click two holes or drag from one to the other."],
 "单击画布添加文字，双击文字重新编辑": ["點選畫布新增文字，按兩下文字可編輯","Click to add text. Double-click it to edit."],
 "点击孔位放置，R 旋转，Esc 取消": ["點選孔位放置，R 旋轉，Esc 取消","Click to place. R rotates. Esc cancels."],
 "仅移动主体 · 插孔保持固定，拖动主体可调整引脚长度": ["僅移動主體 · 孔位保持固定，拖曳主體可調整接腳長度","Drag the body to adjust lead length. The pins stay in place."],
 "拖动移动整体，按住 ⌥ / Alt 拖动可单独移动主体": ["拖曳可移動整體，按住 ⌥ / Alt 拖曳可單獨移動主體","Drag the part to move it. Hold ⌥ / Alt to move only its body."],
 "拖动端点改接，拖动中间的圆点弯折，双击折点删除": ["拖曳端點改接，拖曳中間的圓點彎折，按兩下轉折點刪除","Drag ends to reconnect or dots to bend. Double-click a bend to remove it."],
 "拖动端点调整引脚，拖动标签单独排版，R 旋转": ["拖曳端點調整接腳，拖曳標籤排版，R 旋轉","Drag terminals or labels to reposition. R rotates."],
 "拖动移动，R 旋转，Esc 取消选择": ["拖曳移動，R 旋轉，Esc 取消選取","Drag to move. R rotates. Esc deselects."],
 "外壳尺寸": ["外殼尺寸","Case size"],
 "引脚布局": ["接腳配置","Leads"],
 "电源轨色线": ["電源軌色線","Rail stripes"],
 "元件标签": ["元件標籤","Part labels"],
 "标签": ["標籤","Label"],
 "引脚数": ["接腳數","Pin count"],
 "缺口样式": ["缺口樣式","Notch"],
 "字号": ["字級","Text size"],
 "直连": ["直連","Direct"],
 "先横": ["先橫","H first"],
 "先竖": ["先直","V first"],
 "绕线": ["繞線","Detour"],
 "电源轨": ["電源軌","Power rails"],
 "单列": ["單列","Single"],
 "双列": ["雙列","Dual"],
 "绘图样式": ["繪圖樣式","Drawing style"],
 "第二版": ["第二版","2nd edition"],
 "第三版": ["第三版","3rd edition"],
 "跟随版式": ["跟隨版式","By style"],
 "显示": ["顯示","Show"],
 "隐藏": ["隱藏","Hide"],
 "画板设置": ["畫板設定","Board settings"],
 "孔位行数": ["孔位列數","Rows"],
 "减少一行": ["減少一列","Remove a row"],
 "增加一行": ["增加一列","Add a row"],
 "电源标记": ["電源標記","Power symbols"],
 "电源文字": ["電源文字","Supply label"],
 "元件参数": ["元件參數","Values"],
 "元件位号": ["元件編號","References"],
 "图纸背景": ["圖紙背景","Background"],
 "书本蓝": ["書本藍","Book blue"],
 "透明": ["透明","Clear"],
 "取消选择": ["取消選取","Deselect"],
 "导线颜色": ["導線顏色","Wire color"],
 "重新布线": ["重新佈線","Reroute"],
 "位号": ["編號","Reference"],
 "文字": ["文字","Text"],
 "型号": ["型號","Part number"],
 "阻值": ["阻值","Resistance"],
 "容量": ["容量","Capacitance"],
 "参数": ["參數","Value"],
 "小": ["小","Small"],
 "中": ["中","Medium"],
 "大": ["大","Large"],
 "自动": ["自動","Auto"],
 "已手动选定尺寸。改回自动即可跟随容量。": ["已手動指定尺寸。改回自動即可跟隨容量。","Size is locked. Select Auto to follow capacitance."],
 "未识别容量，暂用中号。可输入 100nF 或 10μF。": ["無法辨識容量，暫用中號。可輸入 100nF 或 10μF。","Unknown capacitance. Using medium. Try 100nF or 10μF."],
 "尺寸随容量调整。未标单位时按 μF 处理。": ["尺寸隨容量調整。未標單位時以 μF 計算。","Size follows capacitance. The default unit is μF."],
 "弯脚": ["彎腳","Bent"],
 "直脚": ["直腳","Straight"],
 "固定弯脚": ["固定彎腳","Always bent"],
 "手动定位": ["手動定位","Manual"],
 "浅缺口": ["淺缺口","Shallow"],
 "深缺口": ["深缺口","Deep"],
 "常规": ["一般","Regular"],
 "特大": ["特大","Extra large"],
 "文字底框": ["文字底框","Text box"],
 "色环随阻值更新，可输入 470、4.7K、1M。": ["色環隨阻值更新，可輸入 470、4.7K、1M。","Bands follow resistance. Try 470, 4.7K or 1M."],
 "此阻值无法用两位有效数字表示，暂不画色环。": ["此阻值無法用兩位有效數字表示，暫不繪製色環。","Color bands require a value with up to two significant digits."],
 "拖动范围": ["拖曳範圍","Drag"],
 "整体": ["整體","Part"],
 "仅主体": ["僅主體","Body only"],
 "拖动时固定插孔，引脚随主体伸缩。": ["拖曳時固定孔位，接腳隨主體伸縮。","The body moves while the pins stay in their holes."],
 "按住 ⌥ / Alt 拖动可单独移动主体。": ["按住 ⌥ / Alt 拖曳可單獨移動主體。","Hold ⌥ / Alt and drag to move just the body."],
 "翻到另一侧": ["翻到另一側","Flip side"],
 "复位主体": ["重設主體","Reset body"],
 "跟随画板": ["跟隨畫板","Board default"],
 "重置标签位置": ["重設標籤位置","Reset label position"],
 "对调极性": ["對調極性","Swap polarity"],
 "对调引脚": ["對調接腳","Swap ends"],
 "正极": ["正極","Positive"],
 "起点": ["起點","Start"],
 "负极": ["負極","Negative"],
 "终点": ["終點","End"],
 "引脚": ["接腳","Pins"],
 "旋转": ["旋轉","Rotate"],
 "复制": ["複製","Duplicate"],
 "置于顶层": ["移到最上層","Bring to front"],
 "置于底层": ["移到最下層","Send to back"],
 "删除": ["刪除","Delete"],
 "绘制跳线": ["繪製跳線","Jumper wire"],
 "结束接线": ["結束接線","Finish wiring"],
 "依次点击两个孔位。按住 Shift 点击可以添加折点。": ["依序點選兩個孔位。按住 Shift 點選可以新增轉折點。","Click two holes. Shift-click to add bends along the way."],
 "内侧电源轨已连接 {0}。请先移走这些引脚，接线已保留。": ["內側電源軌已連接 {0}。請先移走這些接腳，已保留接線。","Move {0} off the inner rails first. Your wiring is unchanged."],
 "行数范围为 6 到 100": ["列數範圍為 6 到 100","Enter 6 to 100 rows."],
 "{0} 会超出画板，请先移动该元件": ["{0} 會超出畫板，請先移動該元件","Move {0} inside the board first."],
 "{0} 的主体会超出画板，请先调整位置": ["{0} 的主體會超出畫板，請先調整位置","Move the body of {0} inside the board first."],
 "该封装超出可用孔位，请移动芯片或增加行数": ["此封裝超出可用孔位，請移動晶片或增加列數","The package does not fit. Move the chip or add rows."],
 "位号不能为空或重复": ["元件編號不能留白或重複","Each part needs a unique reference."],
 "此处没有足够的孔位": ["此處孔位不足","Not enough holes here."],
 "添加标注": ["新增標註","Add a label"],
 "本图已达到 1200 项，请分图绘制": ["本圖已達 1200 個項目，請分圖繪製","Drawing limit reached (1,200 items). Start another drawing."],
 "已有引脚，当前为叠放绘制": ["已有接腳，目前為重疊放置","is occupied. The pins overlap."],
 "放置角度 {0}°": ["放置角度 {0}°","Rotation {0}°"],
 "旋转后无法对准孔位，请先调整跨度": ["旋轉後無法對準孔位，請先調整跨距","The rotated part does not fit. Adjust the pin spacing."],
 "没有足够的空孔位用于复制": ["沒有足夠的空孔位可供複製","Not enough free holes for a copy."],
 "翻转后的主体会超出画板": ["翻轉後的主體會超出畫板","Flipping would move the body off the board."],
 "图纸名称": ["圖紙名稱","Drawing name"],
 "请选择另一个孔位作为终点": ["請選擇另一個孔位作為終點","Choose a different hole for the other end."],
 "每根线最多 64 个折点": ["每根線最多 64 個轉折點","Each wire supports up to 64 bends."],
 "编辑{0}": ["編輯{0}","Edit {0}"],
 "面包板": ["麵包板","Breadboard"],
 "关闭": ["關閉","Close"],
 "取消": ["取消","Cancel"],
 "确定": ["確定","OK"],
 "已打开「{0}」，可撤销返回原图": ["已開啟「{0}」，可復原回到原圖","Opened “{0}”. Undo to return to the previous drawing."],
 "空白画板": ["空白畫板","Blank board"],
 "新建图纸": ["新增圖紙","New drawing"],
 "空白画板沿用当前样式和行数。打开新图会替换本机草稿，可撤销返回。建议先保存需要保留的工程。": ["空白畫板沿用目前的樣式和列數。開啟新圖會取代本機草稿，可復原回到原圖。請先儲存要保留的專案。","A blank board keeps your style and row count. Starting a new drawing replaces the local draft. You can undo this or save a copy first."],
 "工程文件过大": ["專案檔案過大","The project file is too large."],
 "此 SVG 没有面包板工坊的工程数据": ["此 SVG 沒有麵包板工坊的專案資料","This SVG has no Breadboard Studio project data."],
 "未能读取工程文件，请检查文件格式": ["無法讀取專案，請檢查檔案格式","Cannot read the project. Check the file format."],
 "导出图像": ["匯出圖片","Export image"],
 "格式": ["格式","Format"],
 "SVG 矢量图": ["SVG 向量圖","SVG vector"],
 "PNG 位图": ["PNG 點陣圖","PNG bitmap"],
 "分辨率": ["解析度","Resolution"],
 "SVG 保留工程数据，可重新打开编辑。": ["SVG 保留專案資料，可重新開啟編輯。","SVG includes the project so you can reopen and edit it."],
 "PNG 导出失败，请降低分辨率重试。": ["PNG 匯出失敗，請降低解析度再試。","PNG export failed. Try a lower resolution."],
 "PNG 适合插入讲义或分享。请另存工程以保留编辑能力。": ["PNG 適合插入講義或分享。請另存專案以便日後編輯。","Use PNG for sharing. Save a project file to keep editing."],
 "元件": ["元件","Part"],
 "规格": ["規格","Specification"],
 "数量": ["數量","Qty"],
 "图纸中暂无元件。": ["圖紙中尚無元件。","There are no parts on the board yet."],
 "导出 CSV": ["匯出 CSV","Export CSV"],
 "放置元件": ["放置元件","Place a part"],
 "从元件库拖到孔位，或先选元件再点击。按住 Shift 点击可连续放置。": ["從元件庫拖到孔位，或選取元件再點選。按住 Shift 點選可連續放置。","Drag a part to a hole, or select it and click. Shift-click to place more than one."],
 "绘制跳线 W": ["繪製跳線 W","Wire · W"],
 "点击起点、终点，途中按住 Shift 点击可设折点。选中线后拖动白点调整，双击实心折点删除。": ["點選起點、終點，途中按住 Shift 點選可加轉折點。拖曳白點調整，按兩下實心轉折點即可刪除。","Click the two ends. Shift-click to add bends between them. Drag a white dot to reshape the wire or double-click a solid dot to remove a bend."],
 "编辑 V": ["編輯 V","Edit · V"],
 "单击选择，拖动引脚或标签。双击元件编辑参数。方向键移动，R 旋转，Delete 删除。": ["點選元件，拖曳接腳或標籤。按兩下元件可編輯參數。方向鍵移動，R 旋轉，Delete 刪除。","Select a part and drag its leads or label. Double-click to edit. Use arrow keys to move, R to rotate and Delete to remove."],
 "移动主体": ["移動主體","Move the body"],
 "按住 ⌥ / Alt 拖动，或将「拖动范围」改为「仅主体」，引脚插孔保持固定。方向键微调，点击「复位主体」恢复自动位置。": ["按住 ⌥ / Alt 拖曳，或將「拖曳範圍」改為「僅主體」，孔位保持固定。方向鍵微調，點選「重設主體」恢復自動位置。","Hold ⌥ / Alt and drag or select Body only to keep the pins fixed. Use the arrow keys for fine adjustments. Reset body restores automatic placement."],
 "芯片缺口": ["晶片缺口","Chip notch"],
 "每颗芯片默认使用浅缺口，选中后可改为深缺口。": ["每顆晶片預設為淺缺口，選取後可改為深缺口。","Chips start with a shallow notch. Select a chip to choose a deep one."],
 "电容尺寸": ["電容尺寸","Capacitor size"],
 "按容量分小、中、大。陶瓷电容的两处分界为 10 nF 和 100 nF，电解电容为 10 μF 和 100 μF。可在右侧手动选定尺寸。": ["依容量分為小、中、大。陶瓷電容以 10 nF 和 100 nF 為分界，電解電容以 10 μF 和 100 μF 為分界。可在右側手動選定尺寸。","Automatic sizing uses 10 nF and 100 nF for ceramic capacitors, and 10 μF and 100 μF for electrolytics. Choose a case size to override it."],
 "文字 T": ["文字 T","Text · T"],
 "点击画布添加文字，选中后可改字号、颜色和底框。": ["點選畫布新增文字，選取後可修改字級、顏色和底框。","Click to add text. Select it to change the size, color or box."],
 "查看 1 / 2 / 3": ["檢視 1 / 2 / 3","Views · 1 / 2 / 3"],
 "切换接线、透视和取值图。用右侧设置来切换画法和轨道数量。": ["切換接線、透視和取值圖。用右側設定來切換畫法和電源軌數量。","Switch between wiring, X-ray and values. Set the style and power rails in the right panel."],
 "平移与缩放": ["平移與縮放","Pan and zoom"],
 "按住空格拖动或按 H。滚轮缩放，按 0 还原。": ["按住空白鍵拖曳或按 H。滾輪縮放，按 0 還原。","Hold Space and drag or press H to pan. Scroll to zoom. Press 0 to fit."],
 "文件与撤销": ["檔案與復原","Files and undo"],
 "⌘ / Ctrl + S 保存，O 打开，D 复制，Z 撤销，Shift + Z 重做。Esc 结束当前工具。": ["⌘ / Ctrl + S 儲存，O 開啟，D 複製，Z 復原，Shift + Z 重做。Esc 結束目前工具。","Use ⌘ / Ctrl with S to save, O to open, D to duplicate, Z to undo and Shift + Z to redo. Esc exits a tool."],
 "透视图显示插入引脚的铜条，电源轨按纵向连续绘制。工坊用于绘制插图，不模拟电路。草稿保存在本浏览器，移动文件前请导出工程。": ["透視圖顯示已插入接腳的銅條，電源軌沿縱向連通。工坊用於繪製插圖，不模擬電路。草稿存在此瀏覽器，移動檔案前請先匯出專案。","X-ray highlights strips with pins inserted. Power rails are continuous. This is a drawing tool without simulation. Drafts stay in this browser. Save your project before moving the app."],
 "浏览器草稿不可用，请用「保存」下载工程": ["瀏覽器草稿無法使用，請按「儲存」下載專案","Local drafts are unavailable. Use Save to download your project."],
 "元件外观": ["元件外觀","Part artwork"],
 "内置": ["內建","Built-in"],
 "本地": ["本機","Local"],
 "导入外观…": ["匯入外觀…","Import…"],
 "移除本地外观": ["移除本機外觀","Remove local art"],
 "请选择有效的元件外观 JSON 文件": ["請選擇有效的元件外觀 JSON 檔案","Choose a valid artwork JSON file."],
 "本地外观已启用，仅保存在此浏览器。": ["已套用本機外觀，僅儲存於此瀏覽器。","Local artwork saved in this browser."],
 "已启用，关闭页面前请保存文件。": ["已啟用，關閉頁面前請儲存檔案。","In use for this session only. Keep your file."],
 "数据只在此浏览器中处理。": ["資料只在此瀏覽器中處理。","Files are processed in this browser only."],
};
let language='zh-CN';
const localeKey='breadboard-studio.language.v1';
const variants=s=>Object.hasOwn(messages,s)?[s,...messages[s]]:[s];
const tr=s=>language==='zh-CN'||!Object.hasOwn(messages,s)?s:messages[s][language==='zh-TW'?0:1];
const separator=()=>language==='en'?', ':'、';
const formatText=(s,...args)=>s.replace(/\{(\d+)\}/g,(_,i)=>args[i]);
const partCount=n=>language==='en'?n+(n===1?' part':' parts'):n+' '+(language==='zh-TW'?'個元件':'个元件');
const wireCount=n=>language==='en'?n+(n===1?' wire':' wires'):n+' '+(language==='zh-TW'?'條跳線':'根跳线');
function asLanguage(tag){
 const key=String(tag||'').toLowerCase().replaceAll('_','-');
 if(/^en(-|$)/.test(key))return 'en';
 if(!/^zh(-|$)/.test(key))return null;
 return /-hant\b/.test(key)||(!/-hans\b/.test(key)&&/-(hk|mo|tw)\b/.test(key))?'zh-TW':'zh-CN';
}
function initialLanguage(){
 const url=new URL(location.href);
 let saved;
 try{saved=localStorage.getItem(localeKey)}catch{}
 return asLanguage(url.searchParams.get('lang'))||asLanguage(saved)||
  (navigator.languages||[navigator.language]).map(asLanguage).find(Boolean)||'en';
}
// Remember static source labels once, before any drawing, property fields or
// user-authored text exist in the document. Dynamic views call tr() directly.
function initLanguage(){
 const select=$('language'),labels=[];
 const tree=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(tree.nextNode()){
  const node=tree.currentNode,source=node.nodeValue.trim();
  if(node.parentElement.closest('script,style,svg,#language')||!Object.hasOwn(messages,source))continue;
  labels.push(()=>node.nodeValue=tr(source));
 }
 for(const attr of ['placeholder','title','aria-label']){
  for(const el of document.querySelectorAll('['+attr+']')){
   const key=el.getAttribute(attr);
   labels.push(()=>el.setAttribute(attr,tr(key)));
  }
 }
 function applyLanguage(value){
  language=value;
  document.documentElement.lang=value;
  select.value=value;
  labels.forEach(f=>f());
  document.querySelectorAll('header nav button, .bomlink, footer button').forEach(el=>{
   el.setAttribute('aria-label',el.title||el.textContent.trim());
  });
  toolbar();
  $('tiles').dataset.ed='';
  $('toast').classList.remove('show');
 }
 applyLanguage(initialLanguage());
 select.addEventListener('change',()=>{
  applyLanguage(select.value);
  try{localStorage.setItem(localeKey,language)}catch{}
  try{
   const url=new URL(location.href);
   if(url.searchParams.has('lang')){
    url.searchParams.set('lang',language);
    history.replaceState(null,'',url);
   }
  }catch{}
  select.blur();
  redraw();
 });
}
