# 麵包板工坊

[開啟編輯器](https://redither667.github.io/BreadboardStudio/?lang=zh-TW) · [简体中文](README.md) · [English](README.en.md)

在瀏覽器繪製麵包板接線圖。首次開啟會顯示可編輯的 555 雙燈範例，按「新增」可以選擇空白畫板或其他範例。下載 [docs/index.html](docs/index.html) 後可直接離線使用。

按上方的[檢視範例](https://redither667.github.io/BreadboardStudio/?examples=amplifier&lang=zh-TW)，可預覽 3 個書中實驗和 5 個基礎範例。按 **1**、**2**、**3** 切換接線圖、透視圖和取值圖。選擇「在新分頁編輯」會開啟該範例的獨立草稿，並保留原本的畫布和復原紀錄。

首次使用時會依照瀏覽器偏好選擇語言。右上角可切換繁體中文、簡體中文與英文，並保留畫布、復原紀錄和自訂文字。網址指定的語言優先。

## 書中實驗

在「新增 → 書中實驗」開啟可編輯的接線圖。下方每個連結都有獨立的草稿，不會覆蓋主編輯器的草稿。要恢復初始接線，可在「新增」裡重選實驗。按 **2** 追蹤銅條，按 **3** 查看元件參數，按 **1** 回到接線圖。

- [可調延時燈](https://redither667.github.io/BreadboardStudio/?example=delay&lang=zh-TW) · [可編輯 SVG](docs/examples/delay.svg)。Charles Platt，*Make: Electronics* 第三版，實驗 10，第 96 頁圖 10-21、10-22。在 9 V 雙列電源軌板上，從 10K 可變電阻的滑動端追蹤到 1000 μF 電容及 2N3904 基極。按住 Alt 拖動電晶體外殼，接腳仍留在原孔位。
- [光控變調器](https://redither667.github.io/BreadboardStudio/?example=light-sound&lang=zh-TW) · [可編輯 SVG](docs/examples/light-sound.svg)。Charles Platt，*Make: More Electronics*，實驗 3，第 18 頁圖 3-2 及附錄 B 第 343–344 頁。用第二版單列畫法呈現 5 V 電路。綠色跳線連接 555 的第 2、6 腳。PT334-6C 光電晶體的短腳為集極 C，長腳接第 5 腳。採用原理圖的 100 Ω 串聯電阻及 50 Ω 揚聲器。圖 3-3 的照片改用 63 Ω 揚聲器並省略這顆電阻。
- [雙級音訊放大器](https://redither667.github.io/BreadboardStudio/?example=amplifier&lang=zh-TW) · [可編輯 SVG](docs/examples/amplifier.svg)。Charles Platt，*Make: More Electronics*，實驗 12，第 88–89 頁圖 12-2、12-3。這塊 9 V 單列電源軌板由上往下排列麥克風、LM741 前置放大器、10 kΩ 音量可變電阻與 LM386 功率放大器。按 **2**，沿橘色跳線找出 100 kΩ 回授電阻，再沿綠色跳線從滑動端找到 LM386 的第 3 腳。照片只露出揚聲器引線，接線圖依圖 12-2 補全輸出支路，揚聲器選用附錄 B 第 345 頁建議的最低阻抗 50 Ω。

這些接線圖以內建元件繪製，可修改接線及匯出元件清單和圖片。工坊不模擬計時、發光或聲音。

## 《Make: More Electronics》元件

[開啟 13 種新增元件](https://redither667.github.io/BreadboardStudio/?library=more&lang=zh-TW) · [瀏覽 31 個型號預設](https://redither667.github.io/BreadboardStudio/?library=models&lang=zh-TW) · [兩版外觀對照](docs/examples/more-components.svg)

元件庫上方可篩選清單，切換時會保留畫布。新增元件參考 Charles Platt 的 *Make: More Electronics* 第一版附錄 B 第 343–350 頁與各實驗插圖。

- 感測與聲音包括駐極體麥克風、主動式蜂鳴器、ATS177 霍爾感測器與 ITR9606-F 槽型光耦合器。選取感測器後可查看接腳對應的孔位。
- 開關與調節包括 4 或 8 位指撥開關、DPDT 雙刀按鈕、SPDT 撥桿開關、磁簧開關、DS1E 磁保持繼電器及 ECW1J 旋轉編碼器。點選編號可改變指撥開關的圖示位置。
- 另有 LED 光條、1–40 針的排針與排母、帶引線的 9V 電池。外形依孔距簡化，替代型號的接腳順序可能不同。

搜尋 `LM741`、`74HC164` 或 `4067B` 可直接放置，選取元件後也能更換型號預設。預設涵蓋 25 款晶片、3 款電晶體和 3 款穩壓器。24 腳預設採用寬體封裝，可手動更改接腳數和兩排間距，舊專案保留原有封裝。

## 繪製電路

1. 在右側分別選擇第二版或第三版畫法、單列或雙列電源軌。切換成單列前，請先移開連到內側電源軌的接腳。
2. 從元件庫拖曳到孔位，或先選取元件再點選孔位。拖曳端點可改接。按住 **Option / Alt** 拖曳，或將「拖曳範圍」設為「僅主體」，可固定孔位並單獨調整外殼。用方向鍵微調，按「重設主體」還原。
3. 按 **W** 並點選起點與終點繪製跳線。按住 Shift 點選可新增轉折點，拖曳白點可改變路徑，按兩下實心點即可移除。
4. 按 **R** 旋轉、**T** 加文字、**1 / 2 / 3** 切換檢視模式。按住空白鍵平移，按 **0** 符合視窗，按 Esc 結束工具。透視圖會標示已插入接腳的銅條，電源軌沿縱向連通。工坊僅用於繪圖，沒有電路模擬功能。
5. 按「儲存」下載 JSON 專案。「匯出」可產生能重新編輯的 SVG 或一般 PNG 圖片。「元件清單」可匯出 CSV。草稿只保存在此瀏覽器，換裝置前請儲存專案。

使用 Mac 觸控式軌跡板時，以雙指滑動平移畫布，捏合時會以指標所在位置為中心縮放。按住 ⌘ 或 Ctrl 捲動也能縮放。若滑鼠滾輪被辨識為觸控式軌跡板，可在「操作指南」的「捲動操作」中選擇「滑鼠滾輪縮放」。偏好設定會保存在目前的瀏覽器。

電阻、整流二極體、訊號二極體與磁簧開關的本體長度固定。接腳移到相鄰孔時，本體會移到一側，接腳彎回原孔。選「接腳配置 → 固定彎腳」可在拉開孔距後保留彎腳。按「翻到另一側」可避開其他元件。

電容外殼預設依容量分小、中、大，也可以手動指定。陶瓷電容以 10 nF 和 100 nF 為分界，電解電容以 10 μF 和 100 μF 為分界。晶片預設使用淺缺口，與接腳數無關，可個別選擇深缺口。

在「畫布背景」選擇書本藍或白色，底色會填滿繪圖區。匯出 SVG 和 PNG 時可單獨選擇書本藍、白色或透明。棋盤格僅用於預覽透明區域。舊版透明專案會顯示在白色畫布上，匯出時仍預設為透明。

## 多塊麵包板與 Arduino

「新增」中可直接編輯 [Uno 與迷你麵包板](docs/examples/uno.svg) 和 [跨板外接元件](docs/examples/external.svg)，也可以下載 SVG 以後再開啟。

- 點選「加入板件」，可選 170 孔迷你板、400 或 830 孔麵包板、自訂板、雙排電源軌和 Arduino Uno R3。勾選下方選項可從一塊板開始新圖。
- 拖曳板面空白處可連同元件一起移動。長邊或短邊靠近時放開即可拼接，也可在右側選擇目標和方向。按住 Alt 可關閉吸附。拼接後一起移動，銅條仍各自獨立。
- 選取板面或雙排電源軌即可拆開接縫。兩塊板共用雙排電源軌時，兩側接線區的邊孔到最近的電源孔都相距 3 個孔距。若有小元件跨越接縫，請先移開。跳線、揚聲器、蜂鳴器、電池和外接元件可以跨接獨立板件，拖曳兩端白點即可改接。外接框可單獨移動，按兩下編輯文字，輸入 `|` 換行。
- 按 **W** 連接 Uno，停留在接點可查看名稱。兩側主排針、兩組 ICSP 和 JP2 焊盤共 48 個接點。USB-B 和直流電源插座僅繪製外型。舊專案在首次移動或拆裝板件時轉成多板格式，請用新版開啟。

迷你板、外接框和 Uno 參考第三版圖 6-8、27-2、29-2 和 29-9。依 [BB400](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB400%29-Datasheet.pdf) 和 [Adafruit](https://www.adafruit.com/product/64) 採用 2.54 mm 孔距，板殼為近似尺寸。Uno 參考 [Arduino 官方 CAD](https://docs.arduino.cc/hardware/uno-rev3/) 和 [腳位圖](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf)。

## 外觀與建置

內建元件以程式繪製，畫法參考 Charles Platt 的《Make: Electronics》。本專案為獨立製作，公開版本不含書頁或從書本擷取的元件圖形。

選擇「繪圖樣式 → 元件外觀 → 匯入外觀…」可載入本機外觀 JSON。專案與外觀都在瀏覽器內處理。JSON 專案不包含外觀包，匯出的 SVG 則包含已繪製的圖形及專案資料。

執行 `node build.mjs` 更新 GitHub Pages 使用的 `docs/index.html` 和對照圖。若根目錄有 `artwork.local.json`，只有本機版 HTML 會內嵌該檔案。模型測試使用 `node tests/model.cjs`、`node tests/assemblies.cjs` 和 `node tests/experiments.cjs`，瀏覽器測試（包含 `tests/boards.cjs` 和 `tests/gallery.cjs`）另需 Playwright 與 Chrome。

執行 `node tests/performance.cjs` 可量測拖曳效能並檢查 SVG 元素是否重複使用。也可在指令後加上舊版 HTML 的路徑來比較。

[四種版式](四种版式.svg) · [元件對照](元件对照.svg) · [短接腳](引脚对照.svg) · [主體位置](主体位置.svg) · [晶片缺口](芯片缺口.svg)
