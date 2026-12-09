/*
Natro Macro - UI revamp: WebView2 UI Host (ModernUI.ahk)
Hosts the modern Chromium/WebView2 interface inside a native frameless Windows window
and bridges messages bidirectionally with natro_macro.ahk.

This file is part of "Natro Macro - UI revamp", an unofficial fork of Natro Macro
(https://github.com/NatroTeam/NatroMacro).
Licensed under the GNU General Public License v3.0 (GPL-3.0) or later.
See LICENSE.md in the project root for full license terms. Provided WITHOUT ANY WARRANTY.
*/
#Requires AutoHotkey v2.0
#SingleInstance Force
#NoTrayIcon

SetWorkingDir A_ScriptDir "\.."

#Include "%A_ScriptDir%\..\lib"
#Include "JSON.ahk"

; Ensure 64-bit if available for WebView2 performance
global gGui := 0
global gEnv := 0
global gCtrl := 0
global gWv := 0
global gComKeep := []
global gWebReady := 0
global gPendingMsgs := []
global gWinW := 700
global gWinH := 442
global gMinW := 700
global gMinH := 442
global gClosing := 0
global gUserClosed := 0
global gAlwaysOnTop := 0
global gIsMaximized := 0
global gNormalX := ""
global gNormalY := ""
global gNormalW := 700
global gNormalH := 442

; Read initial window preferences from Natro config
iniCfg := A_WorkingDir "\settings\nm_config.ini"
uiIni := A_WorkingDir "\settings\modern_ui.ini"
if (!FileExist(uiIni) && FileExist(A_WorkingDir "\settings\revolution_ui.ini"))
	try FileCopy(A_WorkingDir "\settings\revolution_ui.ini", uiIni, 0)
initAlwaysOnTop := 0
initTransparency := 0
initX := ""
initY := ""
initW := gWinW
initH := gWinH
initTheme := "dark"
try initAlwaysOnTop := Integer(IniRead(iniCfg, "Settings", "AlwaysOnTop", "0"))
try initTransparency := Integer(IniRead(iniCfg, "Settings", "GuiTransparency", "0"))
try initX := IniRead(iniCfg, "Settings", "GuiX", "")
try initY := IniRead(iniCfg, "Settings", "GuiY", "")
try initW := Max(gMinW, Integer(IniRead(uiIni, "UI", "GuiW", gWinW)))
try initH := Max(gMinH, Integer(IniRead(uiIni, "UI", "GuiH", gWinH)))
try initTheme := IniRead(uiIni, "UI", "Theme", "dark")
gAlwaysOnTop := initAlwaysOnTop ? 1 : 0

; Clamp saved size to current desktop work area
MonitorGetWorkArea(, &waL, &waT, &waR, &waB)
waW := waR - waL, waH := waB - waT
if (waW >= gMinW && initW > waW)
	initW := waW
if (waH >= gMinH && initH > waH)
	initH := waH
gWinW := gNormalW := initW
gWinH := gNormalH := initH

; Create frameless resizable native window with minimize & maximize support
opts := "-Caption +Resize +MaximizeBox +MinSize" gMinW "x" gMinH (initAlwaysOnTop ? " +AlwaysOnTop" : "")
gGui := Gui(opts, "Natro Macro - UI revamp v1.0.0 (Natro Macro v1.1.2)")
gGui.BackColor := (initTheme = "light") ? "F8F9FA" : "1F1F1F"
gGui.OnEvent("Close", (*) => CloseApp(true))

; Enable taskbar minimize/maximize/restore & native resize styles on frameless window
WinSetStyle("+0x00070000 +0x00080000", gGui.Hwnd) ; WS_MAXIMIZEBOX | WS_MINIMIZEBOX | WS_THICKFRAME | WS_SYSMENU

; Remove non-client border drawn by WS_THICKFRAME while keeping native resizing & DWM shadow
OnMessage(0x0083, OnNcCalcSize)    ; WM_NCCALCSIZE
OnMessage(0x0024, OnGetMinMaxInfo) ; WM_GETMINMAXINFO
OnMessage(0x0084, OnNcHitTest)     ; WM_NCHITTEST (for outer border pixels)

; Windows 11 rounded corners + dark frame + drop shadow
ApplyDwmStyle(gGui.Hwnd, initTheme)

; Set Natro icon if available
icoPath := A_WorkingDir "\nm_image_assets\auryn.ico"
if FileExist(icoPath) {
	try {
		hIconBig := DllCall("LoadImageW", "Ptr", 0, "WStr", icoPath, "UInt", 1, "Int", 32, "Int", 32, "UInt", 0x10, "Ptr")
		hIconSm  := DllCall("LoadImageW", "Ptr", 0, "WStr", icoPath, "UInt", 1, "Int", 16, "Int", 16, "UInt", 0x10, "Ptr")
		if hIconBig
			SendMessage(0x0080, 1, hIconBig, , "ahk_id " gGui.Hwnd)
		if hIconSm
			SendMessage(0x0080, 0, hIconSm, , "ahk_id " gGui.Hwnd)
	}
}

; Position safely on screen
showPos := "w" gWinW " h" gWinH
if (IsInteger(initX) && IsInteger(initY)) {
	; Verify within virtual desktop
	vx := SysGet(76), vy := SysGet(77), vw := SysGet(78), vh := SysGet(79)
	ix := Integer(initX), iy := Integer(initY)
	if (ix >= vx && ix < vx + vw - 100 && iy >= vy && iy < vy + vh - 100)
		showPos := "x" ix " y" iy " " showPos
}
gGui.Show(showPos)
; Trigger WM_NCCALCSIZE immediately and snap exact outer window size to gWinW x gWinH
DllCall("user32\SetWindowPos", "Ptr", gGui.Hwnd, "Ptr", 0, "Int", 0, "Int", 0, "Int", gWinW, "Int", gWinH, "UInt", 0x0036) ; SWP_FRAMECHANGED|NOMOVE|NOZORDER|NOACTIVATE
try {
	gGui.GetPos(&gNormalX, &gNormalY, &gNormalW, &gNormalH)
}

if (initTransparency > 0)
	try WinSetTransparent(Max(80, 255 - Floor(initTransparency * 2.55)), gGui.Hwnd)

; Listen for IPC from natro_macro.ahk
OnMessage(0x004A, OnCopyData)
OnMessage(0x0005, OnWindowResize)
OnExit(OnAppExit)

; Initialize WebView2
InitWebView2()

; Heartbeat check to reconnect if natro_macro reloads
SetTimer(WatchNatroConnection, 1500)
return

ApplyDwmStyle(hwnd, theme) {
	; DWMWA_USE_IMMERSIVE_DARK_MODE (20)
	darkVal := (theme = "light") ? 0 : 1
	try DllCall("dwmapi\DwmSetWindowAttribute", "Ptr", hwnd, "UInt", 20, "Int*", darkVal, "UInt", 4)
	; DWMWA_WINDOW_CORNER_PREFERENCE (33) = DWMWCP_ROUND (2)
	corner := 2
	try DllCall("dwmapi\DwmSetWindowAttribute", "Ptr", hwnd, "UInt", 33, "Int*", corner, "UInt", 4)
	; DWMWA_BORDER_COLOR (34)
	borderColor := (theme = "light") ? 0x00D0D5DD : 0x003A3A3A
	try DllCall("dwmapi\DwmSetWindowAttribute", "Ptr", hwnd, "UInt", 34, "UInt*", borderColor, "UInt", 4)
	; Subtle native shadow via MARGINS
	margins := Buffer(16, 0)
	NumPut("Int", 1, "Int", 1, "Int", 1, "Int", 1, margins)
	try DllCall("dwmapi\DwmExtendFrameIntoClientArea", "Ptr", hwnd, "Ptr", margins.Ptr)
}

FindEBWebView() {
	arch := (A_PtrSize = 8) ? "x64" : "x86"
	bases := [
		"C:\Program Files (x86)\Microsoft\EdgeWebView\Application",
		"C:\Program Files\Microsoft\EdgeWebView\Application",
		EnvGet("LocalAppData") "\Microsoft\EdgeWebView\Application"
	]
	bestVer := ""
	bestPath := ""
	for base in bases {
		if !DirExist(base)
			continue
		Loop Files base "\*", "D" {
			dll := A_LoopFileFullPath "\EBWebView\" arch "\EmbeddedBrowserWebView.dll"
			if FileExist(dll) {
				if (!bestVer || VerCompare(A_LoopFileName, bestVer) > 0) {
					bestVer := A_LoopFileName
					bestPath := dll
				}
			}
		}
	}
	return bestPath
}

MakeComHandler(fn, paramCount) {
	qiCb := CallbackCreate((this, riid, ppv) => (NumPut("Ptr", this, ppv), 0), "F", 3)
	addRefCb := CallbackCreate((this) => 1, "F", 1)
	relCb := CallbackCreate((this) => 1, "F", 1)
	invCb := CallbackCreate(fn, "F", paramCount)
	vtbl := Buffer(4 * A_PtrSize, 0)
	NumPut("Ptr", qiCb, "Ptr", addRefCb, "Ptr", relCb, "Ptr", invCb, vtbl)
	obj := Buffer(A_PtrSize, 0)
	NumPut("Ptr", vtbl.Ptr, obj)
	return { obj: obj, vtbl: vtbl, cbs: [qiCb, addRefCb, relCb, invCb] }
}

QueryInterfaceGuid(pUnk, iidStr) {
	guid := Buffer(16, 0)
	DllCall("Ole32\CLSIDFromString", "WStr", iidStr, "Ptr", guid.Ptr, "Int")
	pOut := 0
	hr := ComCall(0, pUnk, "Ptr", guid.Ptr, "Ptr*", &pOut, "Int")
	return (hr = 0) ? pOut : 0
}

InitWebView2() {
	global gComKeep
	dllPath := FindEBWebView()
	if !dllPath {
		MsgBox "Microsoft Edge WebView2 Runtime was not found.`nPlease install Edge WebView2 Runtime from Microsoft to use the Natro Revolution UI.", "WebView2 Required", 0x10
		SendToNatro('{"cmd":"action","name":"showLegacyGui"}')
		ExitApp 1
	}
	hMod := DllCall("LoadLibraryW", "WStr", dllPath, "Ptr")
	fnCreate := DllCall("GetProcAddress", "Ptr", hMod, "AStr", "CreateWebViewEnvironmentWithOptionsInternal", "Ptr")
	if !fnCreate {
		MsgBox "Could not initialize Edge WebView2 Runtime.", "WebView2 Error", 0x10
		SendToNatro('{"cmd":"action","name":"showLegacyGui"}')
		ExitApp 1
	}
	envH := MakeComHandler(OnEnvCreated, 3)
	gComKeep.Push(envH)
	userData := A_WorkingDir "\settings\WebView2Data"
	if !DirExist(userData)
		try DirCreate(userData)
	DllCall(fnCreate, "Int", 1, "Int", 0, "WStr", userData, "Ptr", 0, "Ptr", envH.obj.Ptr, "Int")
}

OnEnvCreated(this, hr, env) {
	global gEnv, gGui, gComKeep
	if (hr != 0 || !env)
		return 0
	gEnv := env
	ObjAddRef(env)
	ctrlH := MakeComHandler(OnCtrlCreated, 3)
	gComKeep.Push(ctrlH)
	ComCall(3, env, "Ptr", gGui.Hwnd, "Ptr", ctrlH.obj.Ptr, "Int")
	return 0
}

UpdateWebViewBounds() {
	global gCtrl, gGui, gMinW, gMinH
	if !gCtrl
		return
	rc := Buffer(16, 0)
	DllCall("GetClientRect", "Ptr", gGui.Hwnd, "Ptr", rc.Ptr)
	try ComCall(6, gCtrl, "Ptr", rc.Ptr)
	cw := NumGet(rc, 8, "Int")
	ch := NumGet(rc, 12, "Int")
	if (cw > 0 && ch > 0) {
		dpi := 96
		try dpi := DllCall("user32\GetDpiForWindow", "Ptr", gGui.Hwnd, "UInt")
		if !dpi
			dpi := 96
		logW := cw * 96.0 / dpi
		logH := ch * 96.0 / dpi
		zoom := Min(logW / gMinW, logH / gMinH)
		zoom := Max(1.0, Min(2.5, zoom))
		try ComCall(8, gCtrl, "Double", zoom) ; ICoreWebView2Controller::put_ZoomFactor
	}
}

SetWebViewBgColor(theme) {
	global gCtrl
	if !gCtrl
		return
	; ICoreWebView2Controller2 IID: {C979903E-D4CA-4228-92EB-47EE3FA96EAB}
	pCtrl2 := QueryInterfaceGuid(gCtrl, "{C979903E-D4CA-4228-92EB-47EE3FA96EAB}")
	if pCtrl2 {
		; COREWEBVIEW2_COLOR { BYTE A; BYTE R; BYTE G; BYTE B; }
		color := (theme = "light") ? 0xFAF9F8FF : 0x1F1F1FFF
		try ComCall(27, pCtrl2, "UInt", color)
		ObjRelease(pCtrl2)
	}
}

OnCtrlCreated(this, hr, ctrl) {
	global gCtrl, gWv, gComKeep, initTheme
	if (hr != 0 || !ctrl)
		return 0
	gCtrl := ctrl
	ObjAddRef(ctrl)

	SetWebViewBgColor(initTheme)
	ComCall(4, ctrl, "Int", 1) ; put_IsVisible(true)
	UpdateWebViewBounds()

	wv := 0
	ComCall(25, ctrl, "Ptr*", &wv) ; get_CoreWebView2
	gWv := wv
	ObjAddRef(wv)

	; Configure settings: clean desktop app feel
	pSettings := 0
	if (ComCall(3, wv, "Ptr*", &pSettings, "Int") = 0 && pSettings) {
		try ComCall(10, pSettings, "Int", 0) ; put_IsStatusBarEnabled(false)
		try ComCall(14, pSettings, "Int", 0) ; put_AreDefaultContextMenusEnabled(false)
		try ComCall(18, pSettings, "Int", 0) ; put_IsZoomControlEnabled(false)
		ObjRelease(pSettings)
	}

	; Subscribe to WebMessageReceived (vtable 34)
	msgH := MakeComHandler(OnWebMessage, 3)
	gComKeep.Push(msgH)
	token := 0
	ComCall(34, wv, "Ptr", msgH.obj.Ptr, "Int64*", &token)

	; Build RFC-compliant file:/// URL (supports spaces & Unicode/Cyrillic paths cleanly)
	htmlPath := A_WorkingDir "\ui\index.html"
	urlBuf := Buffer(4096, 0)
	cch := 2048
	hrUrl := DllCall("shlwapi\UrlCreateFromPathW", "WStr", htmlPath, "Ptr", urlBuf.Ptr, "UInt*", &cch, "UInt", 0, "Int")
	url := (hrUrl = 0) ? StrGet(urlBuf.Ptr, "UTF-16") : ("file:///" StrReplace(htmlPath, "\", "/"))
	ComCall(5, wv, "WStr", url)
	return 0
}

OnNcCalcSize(wParam, lParam, msg, hwnd) {
	global gGui
	if (!gGui || hwnd != gGui.Hwnd)
		return
	if (wParam) {
		; When maximized, clamp client rect to monitor work area so content sits flush and never overflows
		if DllCall("user32\IsZoomed", "Ptr", hwnd, "Int") {
			hMon := DllCall("user32\MonitorFromWindow", "Ptr", hwnd, "UInt", 2, "Ptr") ; MONITOR_DEFAULTTONEAREST
			if hMon {
				mi := Buffer(40, 0)
				NumPut("UInt", 40, mi, 0)
				if DllCall("user32\GetMonitorInfoW", "Ptr", hMon, "Ptr", mi.Ptr, "Int") {
					wL := NumGet(mi, 20, "Int"), wT := NumGet(mi, 24, "Int")
					wR := NumGet(mi, 28, "Int"), wB := NumGet(mi, 32, "Int")
					if (NumGet(lParam, 0, "Int") < wL)
						NumPut("Int", wL, lParam, 0)
					if (NumGet(lParam, 4, "Int") < wT)
						NumPut("Int", wT, lParam, 4)
					if (NumGet(lParam, 8, "Int") > wR)
						NumPut("Int", wR, lParam, 8)
					if (NumGet(lParam, 12, "Int") > wB)
						NumPut("Int", wB, lParam, 12)
				}
			}
		}
		return 0
	}
}

OnGetMinMaxInfo(wParam, lParam, msg, hwnd) {
	global gGui, gMinW, gMinH
	if (!gGui || hwnd != gGui.Hwnd)
		return
	dpi := 96
	try dpi := DllCall("user32\GetDpiForWindow", "Ptr", hwnd, "UInt")
	if !dpi
		dpi := 96
	minW := Round(gMinW * dpi / 96)
	minH := Round(gMinH * dpi / 96)
	; MINMAXINFO.ptMinTrackSize is at offset 24 (x) and 28 (y)
	NumPut("Int", minW, lParam, 24)
	NumPut("Int", minH, lParam, 28)

	; Keep maximized frameless window strictly inside the monitor's work area (never covering the taskbar)
	hMon := DllCall("user32\MonitorFromWindow", "Ptr", hwnd, "UInt", 2, "Ptr") ; MONITOR_DEFAULTTONEAREST
	if hMon {
		mi := Buffer(40, 0)
		NumPut("UInt", 40, mi, 0)
		if DllCall("user32\GetMonitorInfoW", "Ptr", hMon, "Ptr", mi.Ptr, "Int") {
			mL := NumGet(mi, 4, "Int"),  mT := NumGet(mi, 8, "Int")
			mR := NumGet(mi, 12, "Int"), mB := NumGet(mi, 16, "Int")
			wL := NumGet(mi, 20, "Int"), wT := NumGet(mi, 24, "Int")
			wR := NumGet(mi, 28, "Int"), wB := NumGet(mi, 32, "Int")
			; If taskbar is set to auto-hide (work area == full monitor), leave 2px so taskbar can still unhide
			if (wL = mL && wT = mT && wR = mR && wB = mB) {
				abd := Buffer(A_PtrSize = 8 ? 48 : 36, 0)
				NumPut("UInt", abd.Size, abd, 0)
				if (DllCall("shell32\SHAppBarMessage", "UInt", 4, "Ptr", abd.Ptr, "UPtr") & 1) ; ABM_GETSTATE & ABS_AUTOHIDE
					wB -= 2
			}
			; MINMAXINFO.ptMaxSize (offset 8, 12) and ptMaxPosition (offset 16, 20)
			NumPut("Int", wR - wL, lParam, 8)
			NumPut("Int", wB - wT, lParam, 12)
			NumPut("Int", wL - mL, lParam, 16)
			NumPut("Int", wT - mT, lParam, 20)
		}
	}
	return 0
}

OnNcHitTest(wParam, lParam, msg, hwnd) {
	global gGui
	if (!gGui || hwnd != gGui.Hwnd)
		return
	if DllCall("user32\IsZoomed", "Ptr", hwnd, "Int")
		return
	x := (lParam & 0xFFFF)
	if (x >= 0x8000)
		x -= 0x10000
	y := ((lParam >> 16) & 0xFFFF)
	if (y >= 0x8000)
		y -= 0x10000
	rc := Buffer(16, 0)
	DllCall("user32\GetWindowRect", "Ptr", hwnd, "Ptr", rc.Ptr)
	L := NumGet(rc, 0, "Int"), T := NumGet(rc, 4, "Int"), R := NumGet(rc, 8, "Int"), B := NumGet(rc, 12, "Int")
	bdr := 6
	onL := (x - L < bdr), onR := (R - x <= bdr), onT := (y - T < bdr), onB := (B - y <= bdr)
	if (onT && onL)
		return 13 ; HTTOPLEFT
	if (onT && onR)
		return 14 ; HTTOPRIGHT
	if (onB && onL)
		return 16 ; HTBOTTOMLEFT
	if (onB && onR)
		return 17 ; HTBOTTOMRIGHT
	if (onL)
		return 10 ; HTLEFT
	if (onR)
		return 11 ; HTRIGHT
	if (onT)
		return 12 ; HTTOP
	if (onB)
		return 15 ; HTBOTTOM
}

OnWindowResize(wParam, lParam, msg, hwnd) {
	global gGui, gIsMaximized, gNormalX, gNormalY, gNormalW, gNormalH
	if (gGui && hwnd = gGui.Hwnd) {
		UpdateWebViewBounds()
		if (wParam != 1) { ; ignore SIZE_MINIMIZED
			isMax := (wParam = 2) ? 1 : 0
			if (isMax != gIsMaximized) {
				gIsMaximized := isMax
				corner := isMax ? 1 : 2 ; DWMWCP_DONOTROUND when maximized, DWMWCP_ROUND when restored
				try DllCall("dwmapi\DwmSetWindowAttribute", "Ptr", hwnd, "UInt", 33, "Int*", corner, "UInt", 4)
				PostJsonToWeb(JSON.stringify(Map("type", "windowState", "maximized", isMax), 0))
			}
			if (!isMax) {
				try gGui.GetPos(&gNormalX, &gNormalY, &gNormalW, &gNormalH)
			}
		}
	}
}

OnWebMessage(this, sender, args) {
	pStr := 0
	ComCall(4, args, "Ptr*", &pStr) ; get_WebMessageAsJson
	if !pStr
		return 0
	jsonStr := StrGet(pStr, "UTF-16")
	DllCall("Ole32\CoTaskMemFree", "Ptr", pStr)
	SetTimer(() => HandleWebMessage(jsonStr), -1)
	return 0
}

HandleWebMessage(jsonStr) {
	global gGui, gWebReady, gPendingMsgs
	data := 0
	try data := JSON.parse(jsonStr)
	catch
		return
	if !(data is Map)
		return

	; Handle native window chrome commands directly in UI host
	if (data.Has("type") && data["type"] = "window") {
		act := data.Has("action") ? data["action"] : ""
		switch act {
			case "drag":
				DllCall("user32\ReleaseCapture")
				PostMessage(0x00A1, 2, 0, , "ahk_id " gGui.Hwnd) ; WM_NCLBUTTONDOWN HTCAPTION
			case "resize":
				if !DllCall("user32\IsZoomed", "Ptr", gGui.Hwnd, "Int") {
					static htMap := Map("w", 10, "e", 11, "n", 12, "nw", 13, "ne", 14, "s", 15, "sw", 16, "se", 17)
					dir := data.Has("dir") ? data["dir"] : ""
					if htMap.Has(dir) {
						DllCall("user32\ReleaseCapture")
						PostMessage(0x00A1, htMap[dir], 0, , "ahk_id " gGui.Hwnd)
					}
				}
			case "toggleMax":
				if DllCall("user32\IsZoomed", "Ptr", gGui.Hwnd, "Int")
					gGui.Restore()
				else
					gGui.Maximize()
			case "minimize":
				gGui.Minimize()
			case "close":
				CloseApp(true)
			case "setThemeBg":
				th := data.Has("theme") ? data["theme"] : "dark"
				gGui.BackColor := (th = "light") ? "F8F9FA" : "1F1F1F"
				ApplyDwmStyle(gGui.Hwnd, th)
				SetWebViewBgColor(th)
			case "ready":
				gWebReady := 1
				UpdateWebViewBounds()
				; Flush any pending state pushed before web ready
				for m in gPendingMsgs
					PostJsonToWeb(m)
				gPendingMsgs := []
				PostJsonToWeb(JSON.stringify(Map("type", "windowState", "maximized", DllCall("user32\IsZoomed", "Ptr", gGui.Hwnd, "Int") ? 1 : 0), 0))
				; Shake hands with natro_macro.ahk
				SendToNatro(JSON.stringify(Map("cmd", "hello", "hwnd", A_ScriptHwnd), 0))
		}
		return
	}

	; Forward all Natro commands directly to natro_macro.ahk
	; If starting macro from UI button, hand off Windows foreground lock cleanly to Roblox
	; and drop non-AlwaysOnTop UI behind Roblox so WebView2 never covers Gdip screen checks.
	if (data.Has("cmd") && data["cmd"] = "action" && data.Has("name") && data["name"] = "start") {
		YieldFocusToRoblox()
	}
	SendToNatro(jsonStr)
}

YieldFocusToRoblox() {
	global gGui, gAlwaysOnTop
	try DllCall("user32\AllowSetForegroundWindow", "Int", -1)
	if (!gAlwaysOnTop && gGui) {
		; HWND_BOTTOM (1) | SWP_NOSIZE (0x1) | SWP_NOMOVE (0x2) | SWP_NOACTIVATE (0x10)
		try DllCall("user32\SetWindowPos", "Ptr", gGui.Hwnd, "Ptr", 1, "Int", 0, "Int", 0, "Int", 0, "Int", 0, "UInt", 0x0013)
	}
	try {
		if WinExist("Roblox ahk_exe RobloxPlayerBeta.exe")
			WinActivate "Roblox ahk_exe RobloxPlayerBeta.exe"
		else if WinExist("Roblox")
			WinActivate "Roblox"
	}
}

PostJsonToWeb(jsonStr) {
	global gWv, gWebReady, gPendingMsgs
	if (!gWv || !gWebReady) {
		gPendingMsgs.Push(jsonStr)
		if (gPendingMsgs.Length > 8)
			gPendingMsgs.RemoveAt(1)
		return
	}
	try ComCall(32, gWv, "WStr", jsonStr) ; PostWebMessageAsJson (vtable 32)
}

OnCopyData(wParam, lParam, msg, hwnd) {
	lpData := NumGet(lParam + 2 * A_PtrSize, "Ptr")
	if !lpData
		return 0
	jsonStr := StrGet(lpData, "UTF-16")
	SetTimer(() => HandleNatroMessage(jsonStr), -1)
	return 1
}

HandleNatroMessage(jsonStr) {
	global gGui, gAlwaysOnTop
	; Check if it's a native window property update (AlwaysOnTop / Transparency)
	try {
		obj := JSON.parse(jsonStr)
		if (obj is Map && obj.Has("type")) {
			if (obj["type"] = "windowProp") {
				if obj.Has("alwaysOnTop") {
					gAlwaysOnTop := Integer(obj["alwaysOnTop"]) ? 1 : 0
					WinSetAlwaysOnTop(gAlwaysOnTop, gGui.Hwnd)
				}
				if obj.Has("transparency") {
					t := Max(0, Min(70, Integer(obj["transparency"])))
					WinSetTransparent((t = 0) ? "Off" : Max(80, 255 - Floor(t * 2.55)), gGui.Hwnd)
				}
				return
			}
			; If macro started via hotkey (F1) while UI is in front, drop non-AlwaysOnTop UI behind Roblox
			if (obj["type"] = "lockUpdate" && obj.Has("macroState") && Integer(obj["macroState"]) = 2 && !gAlwaysOnTop) {
				try DllCall("user32\SetWindowPos", "Ptr", gGui.Hwnd, "Ptr", 1, "Int", 0, "Int", 0, "Int", 0, "Int", 0, "UInt", 0x0013)
			}
		}
	}
	PostJsonToWeb(jsonStr)
}

FindNatroHwnd() {
	prev := A_DetectHiddenWindows
	DetectHiddenWindows 1
	hwnd := WinExist("natro_macro.ahk ahk_class AutoHotkey")
	DetectHiddenWindows prev
	return hwnd
}

SendToNatro(jsonStr) {
	hwnd := FindNatroHwnd()
	if !hwnd
		return 0
	buf := Buffer((StrLen(jsonStr) + 1) * 2, 0)
	StrPut(jsonStr, buf, "UTF-16")
	cds := Buffer(3 * A_PtrSize, 0)
	NumPut("UPtr", 0x5256, "UPtr", buf.Size, "Ptr", buf.Ptr, cds)
	res := 0
	DllCall("user32\SendMessageTimeoutW"
		, "Ptr", hwnd
		, "UInt", 0x004A
		, "UPtr", 0x5256
		, "Ptr", cds.Ptr
		, "UInt", 0x2
		, "UInt", 500
		, "UPtr*", &res
		, "Ptr")
	return res
}

WatchNatroConnection() {
	static lastHwnd := 0, missingCount := 0
	hwnd := FindNatroHwnd()
	if hwnd {
		missingCount := 0
		if (hwnd != lastHwnd) {
			lastHwnd := hwnd
			if gWebReady
				SendToNatro(JSON.stringify(Map("cmd", "hello", "hwnd", A_ScriptHwnd), 0))
		}
	} else {
		missingCount++
		; If natro_macro is gone for >6 seconds (not just a quick Reload), exit UI cleanly
		if (missingCount >= 4 && lastHwnd != 0)
			CloseApp(false)
	}
}

SaveWindowPos() {
	global gGui, gMinW, gMinH, gNormalX, gNormalY, gNormalW, gNormalH
	try {
		isZoomed := DllCall("user32\IsZoomed", "Ptr", gGui.Hwnd, "Int")
		isIconic := DllCall("user32\IsIconic", "Ptr", gGui.Hwnd, "Int")
		if (!isZoomed && !isIconic) {
			gGui.GetPos(&wx, &wy, &ww, &wh)
		} else {
			wx := gNormalX, wy := gNormalY, ww := gNormalW, wh := gNormalH
		}
		if (IsInteger(wx) && IsInteger(wy) && wx > -1000 && wy > -1000) {
			IniWrite(wx, A_WorkingDir "\settings\nm_config.ini", "Settings", "GuiX")
			IniWrite(wy, A_WorkingDir "\settings\nm_config.ini", "Settings", "GuiY")
		}
		if (IsInteger(ww) && IsInteger(wh) && ww >= gMinW && wh >= gMinH) {
			IniWrite(ww, A_WorkingDir "\settings\modern_ui.ini", "UI", "GuiW")
			IniWrite(wh, A_WorkingDir "\settings\modern_ui.ini", "UI", "GuiH")
		}
	}
}

CloseApp(exitNatro := false) {
	global gClosing, gUserClosed
	if gClosing
		return
	gClosing := 1
	gUserClosed := exitNatro
	SaveWindowPos()
	if exitNatro {
		SendToNatro('{"cmd":"action","name":"exit"}')
		Sleep 120
	}
	ExitApp 0
}

OnAppExit(*) {
	global gCtrl, gWv, gEnv
	SaveWindowPos()
	try {
		if gCtrl {
			ComCall(24, gCtrl) ; ICoreWebView2Controller::Close
			ObjRelease(gCtrl)
			gCtrl := 0
		}
		if gWv {
			ObjRelease(gWv)
			gWv := 0
		}
		if gEnv {
			ObjRelease(gEnv)
			gEnv := 0
		}
	}
}
