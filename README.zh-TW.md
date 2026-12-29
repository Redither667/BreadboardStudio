# 麵包板工坊

[開啟編輯器](https://redither667.github.io/BreadboardStudio/?lang=zh-TW) · [简体中文](README.md) · [English](README.en.md)

在瀏覽器繪製麵包板接線圖。首次開啟會顯示可編輯的 555 雙燈範例，按「新增」可以選擇空白畫板或其他範例。下載 [docs/index.html](docs/index.html) 後可直接離線使用。

按上方的[檢視範例](https://redither667.github.io/BreadboardStudio/?examples=amplifier&lang=zh-TW)，可預覽 4 個書中實驗和 5 個基礎範例。按 **1**、**2**、**3** 切換接線圖、透視圖和取值圖。選擇「在新分頁編輯」會開啟範例原圖，並保留原本的畫布和復原紀錄。重新整理範例頁會還原原圖。要保留修改，請先按「儲存」下載 JSON 專案。

首次使用時會依照瀏覽器偏好選擇語言。右上角可切換繁體中文、簡體中文與英文，並保留畫布、復原紀錄和自訂文字。網址指定的語言優先。

## 電路模擬

按右上角的 **模擬**，直接在編輯畫布上執行目前的電路或選擇獨立實驗。進入模擬或切換電路時會自動顯示全圖。拖曳畫布可平移，用滾輪或觸控板雙指縮放，按 **0** 重新顯示全圖。重設和切換模式都會保留目前的視角。再按同一位置的 **結束模擬**，即可回到原來的編輯視角。

左欄可操作開關、旋鈕和感測器。點選元件，右欄會顯示它的讀數、最近 8 秒的曲線和參數。窄螢幕上可用頂端的 **控制** 和 **詳情** 開啟兩欄。左右拖動可變電阻的旋鈕可調整滑動端，0% 和 100% 分別接通端子 2 和 3。按開關、按鈕或單個指撥開關，第二版和第三版的實物圖都會同步顯示狀態。可以暫停、調速或每次前進 0.1 秒。切換模式、修改參數或按「重設」會清除電荷及損壞，開關回到初始位置。

- **理想模擬**忽略漏電及損壞。試試[電容保壓](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=ideal&lang=zh-TW)，執行一秒後斷開 S1，C1 兩端仍維持約 9 V。
- **半理想模擬**為電容並聯漏電電阻。開啟[同一電路](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=semi&lang=zh-TW)，10 μF 的電容透過約 5.33 MΩ 放電，斷開 S1 約 10 秒後剩約 7.46 V。也可以比較 [555 雙燈](https://redither667.github.io/BreadboardStudio/?sim=timer&simMode=semi&lang=zh-TW)的閃爍週期。
- 執行[電阻過載](https://redither667.github.io/BreadboardStudio/?sim=overload&simMode=semi&lang=zh-TW)，150 Ω 電阻在 9 V 下消耗 0.54 W，超過預設的 0.25 W。持續過載時熱負荷逐漸上升，達到 100% 時視為燒毀開路。把額定功率改為 1 W 再試一次。提前降低功耗能讓尚未燒毀的元件冷卻。

半理想模式依容量、型號、LED 顏色與直徑自動取值。按參考型號可開啟手冊。手動調整的欄位旁有圓點，其他欄位仍隨元件變化。儲存參數後會保留修改及舊圖紙的自訂值。若要重新跟隨規格，按「恢復自動取值」並儲存。電荷及損壞狀態不會寫入專案。

**參考元件與取值**　漏電依手冊上限或絕緣電阻下限線性換算，實際樣品可能小得多。電容量 C 用 μF，額定電壓 V 用伏特，漏電上限用 μA。

- [Panasonic M-A](https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf) 電解電容在 20 °C 施加額定電壓 2 分鐘後，6.3–100 V 系列取 max(0.01 CV, 3)，160–450 V 系列取 0.06 CV + 10。等效漏電電阻為額定電壓除以漏電上限。小於 10 μF 預設選 50 V，其餘選 16 V。
- [KEMET Goldmax C32X X7R](https://content.kemet.com/datasheets/KEM_C1050_GOLDMAX_X7R.pdf#page=4) 陶瓷電容採用 25 °C、額定電壓 120 秒的絕緣電阻下限。小於 0.18 μF 取 min(1000/C, 100000) MΩ，其餘取 min(100/C, 10000) MΩ。4.7 μF 以下含 4.7 μF 預設選 50 V，更大選 25 V。
- [YAGEO CFR-25](https://www.yageogroup.com/component-documentation/download/specsheet/CFR-25JR-52-3K3#page=3) 電阻與 [Bourns 3296](https://www.bourns.com/docs/Product-Datasheets/3296.pdf) 可變電阻分別採用 70 °C 下的 0.25 W 及 0.5 W。
- [Vishay 1N4148](https://www.vishay.com/docs/81857/1n4148.pdf) 在 25 °C 的反向漏電上限為 25 nA（20 V）及 5 μA（75 V）。[1N4001–1N4007](https://www.vishay.com/docs/88503/1n4001.pdf) 依各自的反向耐壓取 5 μA 上限，平均整流電流上限為 1 A。
- LED 依 3 mm 及 5 mm 分別查表。例如紅色 [Kingbright WP7113ID](https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf#page=2) 在 10 mA 下典型壓降為 1.9 V，最大直流電流 30 mA，最大功耗 75 mW。

**電晶體接腳順序**　選取電晶體後在「接腳順序」下方查看各腳的孔號。自動模式依參考封裝選取，例如 TO-92 的 [PN2222A](https://www.onsemi.com/download/data-sheet/pdf/pn2222a-d.pdf) 為 EBC，[P2N2222A](https://www.onsemi.com/download/data-sheet/pdf/p2n2222a-d.pdf) 與 [BC547](https://www.onsemi.com/download/data-sheet/pdf/bc550-d.pdf) 為 CBE，[2SA1015](https://www.cieri.net/Documenti/Data%20Sheets/Transistors/2SA1015%20%28Toshiba%29.pdf) 為 ECB。接腳順序對應圖紙的三個位置，旋轉後仍跟隨元件。同名元件可能因廠商與封裝而有不同接腳順序，舊圖中的 2N2222 預設參考 PN2222A。請核對實物的資料表。可手動指定六種排列，改序時保持孔位不變，繪圖與模擬共用設定。選回「自動」即可跟隨型號。

**動手試驗**　從模擬選單選取實驗，按「在畫布上編輯」即可改線，可復原至原圖。

- [雙管交替閃光](https://redither667.github.io/BreadboardStudio/?sim=transistors&simMode=semi&lang=zh-TW)讓兩顆 NPN 交替驅動 LED。重設時將一顆耦合電容預充到電源電壓的 2%，讓完全對稱的電路起振。可查看 VBE、VCE、IB、IC 及截止、放大、飽和狀態。舊版的雙管燈和延時燈若未記錄腳序，請核對原圖由上至下的 CBE 排列。
- 比較繼電器[有續流二極體](https://redither667.github.io/BreadboardStudio/?sim=flyback&simMode=semi&lang=zh-TW)和[無續流二極體](https://redither667.github.io/BreadboardStudio/?sim=unprotected&simMode=semi&lang=zh-TW)的差異。閉合 S1，前進 0.1 秒後斷開。DPDT 和 4100 依線圈電流與延遲切換接點。線圈電阻及動作時間參考 [Omron G5V-2](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g5v_2.pdf#page=2) 等資料表，電感、寄生參數與電晶體增益採用估值。半理想模式對超過耐壓的[感性關斷突波](https://www.ti.com/lit/an/slvae30e/slvae30e.pdf)以開路失效示範，無法預測實際峰值及損壞時間。
- [光溫警報器](https://redither667.github.io/BreadboardStudio/?sim=alarm&simMode=semi&lang=zh-TW)以光敏電阻、NTC 和 LM339 控制主動式蜂鳴器。[按鍵計數器](https://redither667.github.io/BreadboardStudio/?sim=counter&simMode=semi&lang=zh-TW)每次閉合 S1 時由 [4026B](https://www.ti.com/lit/ds/symlink/cd4026b.pdf) 計數，共陰七段顯示器逐段亮起。另支援 4011、4069、4013、4017、LM741、LM386、7805、7806、78M33 和 ULN2003 的簡化模型。
- [Uno 閃燈](https://redither667.github.io/BreadboardStudio/?sim=uno&simMode=semi&lang=zh-TW)使用模擬 USB 電源。展開「Uno 程式」修改 setup 和 loop，支援 pinMode、digitalWrite、analogWrite、delay，以及以 digitalRead 或 analogRead 為條件的單句 if。loop 至少有一個 1–60000 ms 的 delay。D3、5、6、9、10、11 統一採用 500 Hz PWM。僅直譯這些指令，不編譯 C++，不存取實體[開發板](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf)。選取目前圖紙時可儲存程式。

**模型範圍**　每次使用一對直流電源線、一組電池或一塊 Uno。支援獨立板、分段電源軌、跳線、電阻、電容、可變電阻、開關、磁簧開關、二極體、LED 與 8 腳 555。電源短路或遇到尚未建模的元件時停止計算。時間步長上限為 5 ms，依電路和開關狀態縮短。

**音訊**　麥克風使用合成正弦波，執行時可調整頻率和振幅。理想模式將喇叭視為電阻，半理想模式串聯音圈電感，預設 0.2 mH 參考 [VISATON FRS 5 (8 Ω)](https://www.visaton.de/index.php/en/products/drivers/fullrange-systems/frs-5-8-ohm)。其他喇叭也用這個初值，可依實物修改。波形和 RMS 顯示喇叭端電壓，試聽訊號取自音圈電流。按「試聽」以 48 kHz、1× 播放，暫停即靜音。試聽音量只影響播放。模型未模擬振膜、音箱和環境聲學。

**教學假設**　取功率比、正向電流比及電壓比的平方三者中的最大值估算負荷。矽二極體正向壓降近似取 0.7 V，未模擬反向崩潰曲線。電解電容反接時假定限值為 1 V。統一採用 4 秒時間常數，失效一律開路。參數及失效時間僅供示範，不能據此判斷實物安全。模型參考 [KEMET 電容等效電路](https://content.kemet.com/datasheets/F3101_MIL-PRF-11015.pdf#page=2)、[Vishay 電阻脈衝負載說明](https://www.vishay.com/docs/28810/pulseloadhandling.pdf)及 [TI NE555 說明](https://www.ti.com/product/NE555)。

## 書中實驗

在「新增 → 書中實驗」開啟可編輯的接線圖。下方連結每次都會開啟原圖，不會讀寫主畫布的草稿。按 **2** 追蹤銅條，按 **3** 查看元件參數，按 **1** 回到接線圖。

- [電子雙骰子](https://redither667.github.io/BreadboardStudio/?example=dice&lang=zh-TW) · [可編輯 SVG](docs/examples/dice.svg) · [執行模擬](https://redither667.github.io/BreadboardStudio/?sim=dice&lang=zh-TW)。Charles Platt，*Make: Electronics* 第三版，實驗 23，第 225–226 頁圖 23-14、23-15。按「執行」，再按右側 S1 擲骰，再按一次 S1 停住。按左側 S2 接入 100 μF 電容，讓 555 減速。74HC08 讓 74HC393 的兩組計數器分別在數到 6 時歸零，74HC27 和 74HC32 將 36 種組合顯示在板上的 14 顆 LED 上。
- [可調延時燈](https://redither667.github.io/BreadboardStudio/?example=delay&lang=zh-TW) · [可編輯 SVG](docs/examples/delay.svg)。Charles Platt，*Make: Electronics* 第三版，實驗 10，第 96 頁圖 10-21、10-22。在 9 V 雙列電源軌板上，從 10K 可變電阻的滑動端追蹤到 1000 μF 電容及 2N3904 基極。按住 Alt 拖動電晶體外殼，接腳仍留在原孔位。
- [光控變調器](https://redither667.github.io/BreadboardStudio/?example=light-sound&lang=zh-TW) · [可編輯 SVG](docs/examples/light-sound.svg)。Charles Platt，*Make: More Electronics*，實驗 3，第 18 頁圖 3-2 及附錄 B 第 343–344 頁。用第二版單列畫法呈現 5 V 電路。綠色跳線連接 555 的第 2、6 腳。PT334-6C 光電晶體的短腳為集極 C，長腳接第 5 腳。採用原理圖的 100 Ω 串聯電阻及 50 Ω 揚聲器。圖 3-3 的照片改用 63 Ω 揚聲器並省略這顆電阻。
- [雙級音訊放大器](https://redither667.github.io/BreadboardStudio/?example=amplifier&lang=zh-TW) · [可編輯 SVG](docs/examples/amplifier.svg)。Charles Platt，*Make: More Electronics*，實驗 12，第 88–89 頁圖 12-2、12-3。這塊 9 V 單列電源軌板由上往下排列麥克風、LM741 前置放大器、10 kΩ 音量可變電阻與 LM386 功率放大器。按 **2**，沿橘色跳線找出 100 kΩ 回授電阻，再沿綠色跳線從滑動端找到 LM386 的第 3 腳。照片只露出揚聲器引線，接線圖依圖 12-2 補全輸出支路，揚聲器選用附錄 B 第 345 頁建議的最低阻抗 50 Ω。

四張接線圖都能直接模擬，也能改線及匯出元件清單和圖片。試試[可調延時燈](https://redither667.github.io/BreadboardStudio/?sim=delay&simMode=semi&lang=zh-TW)、[光控變調器](https://redither667.github.io/BreadboardStudio/?sim=light-sound&simMode=semi&lang=zh-TW)和[雙級音訊放大器](https://redither667.github.io/BreadboardStudio/?sim=amplifier&simMode=semi&lang=zh-TW)。

## 《Make: More Electronics》元件

[開啟 13 種新增元件](https://redither667.github.io/BreadboardStudio/?library=more&lang=zh-TW) · [瀏覽 54 個型號預設](https://redither667.github.io/BreadboardStudio/?library=models&lang=zh-TW) · [兩版外觀對照](docs/examples/more-components.svg)

元件庫上方可篩選清單，切換時會保留畫布。新增元件參考 Charles Platt 的 *Make: More Electronics* 第一版附錄 B 第 343–350 頁與各實驗插圖。

- 感測與聲音包括駐極體麥克風、主動式蜂鳴器、ATS177 霍爾感測器與 ITR9606-F 槽型光耦合器。選取感測器後可查看接腳對應的孔位。
- 開關與調節包括 4 或 8 位指撥開關、DPDT 雙刀按鈕、SPDT 撥桿開關、磁簧開關、DS1E 磁保持繼電器及 ECW1J 旋轉編碼器。點選編號可改變指撥開關的圖示位置。
- 另有 LED 光條、1–40 針的排針與排母、帶引線的 9V 電池。外形依孔距簡化，替代型號的接腳順序可能不同。

搜尋 `LM741`、`74HC164` 或 `4067B` 可直接放置，選取元件後也能更換型號預設。預設涵蓋 32 款晶片、19 款電晶體和 3 款穩壓器。24 腳預設採用寬體封裝，可手動更改接腳數和兩排間距，舊專案保留原有封裝。

## 《麵包板電子製作130例》與分段電源軌

[開啟書中元件清單](https://redither667.github.io/BreadboardStudio/?library=130&lang=zh-TW)。依王曉鵬編《麵包板電子製作130例》表 1-1-1、1-6-1 整理。可搜尋瓷片電容的 102–104 標記、MG45、9012 / 9013、4011 / 4013 / 4017 / 4069。另有 3 mm LED、六腳 4100 繼電器、四節 AA 電池盒、探針與觸摸電極。4100 的兩個 COM 接腳相通，實際腳位請核對手邊的元件。

兩種版式下，雙列電源軌預設顯示色線，單列電源軌（含 SYB-120 和 SYB-130）預設隱藏。選取板件，在右側「電源軌色線」選擇「顯示」「隱藏」或恢復預設。選取雙列板主體可同時設定兩側，點選單側電源軌只改這一側。拆開、拼接或複製後，各電源軌仍保留各自的設定。隱藏色線會保留 X、Y 標記和分段符號。

加入或選取板件，可切換電源軌分段與否。數字代表從軌道首孔起累計的孔數，每五孔可切換斷點。[SYB-130](https://szhenghongtong.en.made-in-china.com/product/MQkRanzUuYhX/China-Syb-130-760-Point-Solderless-Breadboard.html) 依圖 1-2-4 預設為 20 + 15 + 20 孔。[SYB-120](https://electropeak.com/bread-board-8-5-46-175mm) 與 [MB-102 類雙排板](https://www.handsontec.com/dataspecs/m102-830-bread-board.pdf) 預設不分段，分段時從 25 + 25 孔開始，可依實物調整。830 孔板沿用 BB830 尺寸。選取單側電源軌可獨立調整。原有專案的連續軌保留連通。

電池以 2.54 mm 孔距為比例尺。[9V 電池](https://data.energizer.com/pdfs/522.pdf) 含接頭為 26.5 × 48.5 mm，[並排電池盒](https://www.adafruit.com/product/3859) 為 62.3 × 57 mm，[AA 電池](https://data.energizer.com/pdfs/E91NA0426.pdf) 直徑 14.5 mm、長 50.5 mm。新放置時主體排在板外，可拖曳外殼調整位置。

## 繪製電路

1. 在右側分別選擇第二版或第三版畫法、單列或雙列電源軌。切換成單列前，請先移開連到內側電源軌的接腳。
2. 從元件庫拖曳到孔位，或先選取元件再點選孔位。拖曳端點可改接。按住 **Option / Alt** 拖曳，或將「拖曳範圍」設為「僅主體」，可固定孔位並單獨調整外殼。用方向鍵微調，按「重設主體」還原。
   - 選取電晶體後，拖曳三個白點可分別改接射極 E、基極 B、集極 C。游標停在白點上時，狀態列會顯示接腳和孔號。E、C 在同一行或同一列且相距兩格時，工坊會沿兩腳的中垂線辨識 B 的 **−2、−1、0、+1** 四種偏移。選擇偏移值只移動 B。其他排列採用自由配置。按「重設主體」可依目前的孔位重新放置外殼，三個接腳均保持原位。
3. 按 **W** 並點選起點與終點繪製跳線。途中按住 Shift 點選可新增轉折點。選取跳線後，拖曳白點新增轉折點，拖曳實心點調整，按兩下實心點刪除。
   轉折點靠近孔時會吸附到孔心，孔間可自由放置。按住 **⌥ / Alt** 可暫停吸附，也可在繪製或選取跳線時關閉右側的「轉折點吸附到孔心」。只有跳線兩端接入電路。
4. 按 **R** 旋轉、**T** 加文字、**1 / 2 / 3** 切換檢視模式。按住空白鍵平移，按 **0** 符合視窗，按 Esc 結束工具。透視圖會標示已插入接腳的銅條，電源軌依斷點分段顯示。按「模擬」試跑支援的電路。
5. 按「儲存」下載 JSON 專案。「匯出」可產生能重新編輯的 SVG 或一般 PNG 圖片。「元件清單」可匯出 CSV。草稿只保存在此瀏覽器，換裝置前請儲存專案。

從「常用元件」選擇**電源線**，點選任一插孔或空白處，每次放置一條。電源軌和 Arduino 的 GND 孔會自動辨識極性，按住 ⌥ / Alt 可關閉吸附。選取後可改極性和文字，拖曳圓頭調整方向和長度，拖曳白點改接，拖曳線身整體移動。舊專案和可編輯 SVG 裡的電源標記會自動轉換為獨立電源線。

放置前可在右側選擇八個方向之一，或點選方向盤中央的「自動」，由孔位決定朝向。長度以孔距為單位，設定值會套用到本次開啟頁面期間後續放置的電源線。選取後只調整這一條。「預設長度」保留目前方向，依版式和孔位調整線長。

使用 Mac 觸控式軌跡板時，以雙指滑動平移畫布，捏合時會以指標所在位置為中心縮放。按住 ⌘ 或 Ctrl 捲動也能縮放。若滑鼠滾輪被辨識為觸控式軌跡板，可在「操作指南」的「捲動操作」中選擇「滑鼠滾輪縮放」。偏好設定會保存在目前的瀏覽器。

電阻、整流二極體、訊號二極體與磁簧開關的本體長度固定。接腳移到相鄰孔時，本體會移到一側，接腳彎回原孔。選「接腳配置 → 固定彎腳」可在拉開孔距後保留彎腳。按「翻到另一側」可避開其他元件。

電容外殼預設依容量分小、中、大，也可以手動指定。陶瓷電容以 10 nF 和 100 nF 為分界，電解電容以 10 μF 和 100 μF 為分界。晶片預設使用淺缺口，與接腳數無關，可個別選擇深缺口。

在「畫布背景」選擇書本藍或白色，底色會填滿繪圖區。匯出 SVG 和 PNG 時可單獨選擇書本藍、白色或透明。棋盤格僅用於預覽透明區域。舊版透明專案會顯示在白色畫布上，匯出時仍預設為透明。

雙腳元件可直接從一孔拖曳到另一孔，按一下仍採用預設間距。也可先用跳線工具點選起點，再選雙腳元件並點選終點。畫完一條跳線可繼續接線，點選選取工具結束。

按住 Shift 點選元件可加選或取消選取。用 ⌘ / Ctrl + C 複製，指向目標孔位後按 ⌘ / Ctrl + V 貼上。整組保留相對位置和轉折點，各自取得新編號。複製板件時會將拼接組與組內元件貼到右側，通往其他獨立板的跳線留在原圖。復原和重做會保留視角。

## 多塊麵包板與 Arduino

「新增」中可直接編輯 [Uno 與迷你麵包板](docs/examples/uno.svg) 和 [跨板外接元件](docs/examples/external.svg)，也可以下載 SVG 以後再開啟。

- 點選「加入板件」，可選 170 孔迷你板、400 或 830 孔麵包板、自訂板、雙排電源軌和 Arduino Uno R3。勾選下方選項可從一塊板開始新圖。
- 點選板面空白處、電源軌或 Uno，按 **R** 順時針旋轉 90°，也可在「朝向」選擇 0°、90°、180° 或 270°。已拼接的板件會一起移動和旋轉，元件接腳仍插在原來的孔位。若旋轉後會重疊，工坊會平移選取的板組，其他板件保持原位。
- 新板預設沒有接頭。只要有一側是平邊，就允許不同長度、錯位或反向拼接。沿邊至少重疊 3 個孔距才會吸附，避免兩個角碰到就連在一起。
- 在板件屬性中開啟「公母接頭」，0° 時左、上為公榫，右、下為母槽。卡扣隨板件旋轉，右側箭頭標示目前方向。雙方都開啟接頭時，板件必須等長、整邊對齊，公榫對準母槽。雙排板主體的開關也會設定兩側同向安裝的獨立電源軌，另選電源軌可單獨設定。
- 拖曳板件讓長邊或短邊對齊後放開，或在右側選擇目標和方向。按住 Alt 可關閉吸附。銅條仍各自獨立。長邊錯開時保留拖曳位置，電源軌首尾相接時優先對齊孔列。
- 選取板面或雙排電源軌即可拆開接縫。兩塊板可共用一組雙排電源軌，或保留各自的電源軌並排拼接。若有小元件跨越接縫，請先移開。跳線、揚聲器、蜂鳴器、電池和外接元件可以跨接獨立板件，拖曳兩端白點即可改接。外接框可單獨移動，按兩下編輯文字，輸入 `|` 換行。
- 按 **W** 連接 Uno，停留在接點可查看名稱。兩側主排針、兩組 ICSP 和 JP2 焊盤共 48 個接點。USB-B 和直流電源插座僅繪製外型。舊專案在首次移動、旋轉或拆裝板件時轉成多板格式，請用新版開啟。

迷你板、外接框和 Uno 參考第三版圖 6-8、27-2、29-2 和 29-9。依 [BB400](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB400%29-Datasheet.pdf) 和 [Adafruit](https://www.adafruit.com/product/64) 採用 2.54 mm 孔距，400 孔板為 54.3 × 84 mm，[BB830](https://www.busboard.com/BB830) 為 54.6 × 165.1 mm。左右兩組電源軌的中心距取估算值 44.61 mm，以便跨規格對齊，孔數和兩端留白依各自型號配置。Uno 參考 [Arduino 官方 CAD](https://docs.arduino.cc/hardware/uno-rev3/) 和 [腳位圖](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf)。

## 外觀與建置

內建元件以程式繪製，畫法參考 Charles Platt 的《Make: Electronics》。本專案為獨立製作，公開版本不含書頁或從書本擷取的元件圖形。

選擇「繪圖樣式 → 元件外觀 → 匯入外觀…」可載入本機外觀 JSON。專案與外觀都在瀏覽器內處理。JSON 專案不包含外觀包，匯出的 SVG 則包含已繪製的圖形及專案資料。

執行 `node build.mjs` 更新 GitHub Pages 使用的 `docs/index.html` 和對照圖。若根目錄有 `artwork.local.json`，只有本機版 HTML 會內嵌該檔案。模型測試使用 `node tests/lab.cjs`、`node tests/simulation.cjs`、`node tests/model.cjs`、`node tests/assemblies.cjs`、`node tests/power.cjs` 和 `node tests/experiments.cjs`，瀏覽器測試（包含 `tests/simulation-ui.cjs`、`tests/sim-view.cjs`、`tests/bends-ui.cjs`、`tests/boards.cjs` 和 `tests/gallery.cjs`）另需 Playwright 與 Chrome。

執行 `node tests/performance.cjs` 可量測拖曳效能並檢查 SVG 元素是否重複使用。也可在指令後加上舊版 HTML 的路徑來比較。

[四種版式](四种版式.svg) · [元件對照](元件对照.svg) · [短接腳](引脚对照.svg) · [主體位置](主体位置.svg) · [晶片缺口](芯片缺口.svg)
