/*
Natro Macro - UI revamp: IPC Bridge (ModernUIBridge.ahk)
Connects Natro Macro v1.1.2 (AutoHotkey32.exe) to the modern WebView2 UI (ModernUI.ahk).
Preserves 100% of Natro Macro's underlying macro engine, settings files, hotkeys, and submacros.

This file is part of "Natro Macro - UI revamp", an unofficial fork of Natro Macro
(https://github.com/NatroTeam/NatroMacro).
Licensed under the GNU General Public License v3.0 (GPL-3.0) or later.
See LICENSE.md in the project root for full license terms. Provided WITHOUT ANY WARRANTY.
*/

Rev_InitUIIni() {
	global RevUIHwnd, Rev_Locked, Rev_Closing, Rev_ActivePreset, Rev_LastPushTick
	if !IsSet(RevUIHwnd)
		RevUIHwnd := 0
	if !IsSet(Rev_Locked)
		Rev_Locked := 0
	if !IsSet(Rev_Closing)
		Rev_Closing := 0
	if !IsSet(Rev_LastPushTick)
		Rev_LastPushTick := 0
	Rev_ActivePreset := "Default"
	ini := A_WorkingDir "\settings\modern_ui.ini"
	if (!FileExist(ini) && FileExist(A_WorkingDir "\settings\revolution_ui.ini"))
		try FileCopy(A_WorkingDir "\settings\revolution_ui.ini", ini, 0)
	if !FileExist(A_WorkingDir "\settings\presets")
		try DirCreate(A_WorkingDir "\settings\presets")
	if !FileExist(ini) {
		try IniWrite("dark", ini, "UI", "Theme")
		try IniWrite("blue", ini, "UI", "Accent")
		try IniWrite("Default", ini, "UI", "ActivePreset")
	}
	try Rev_ActivePreset := IniRead(ini, "UI", "ActivePreset", "Default")
	if !FileExist(A_WorkingDir "\settings\presets\Default.ini") && FileExist(A_WorkingDir "\settings\nm_config.ini")
		try FileCopy(A_WorkingDir "\settings\nm_config.ini", A_WorkingDir "\settings\presets\Default.ini", 1)
}

Rev_FindUI() {
	global RevUIHwnd
	prev := A_DetectHiddenWindows
	DetectHiddenWindows 1
	hwnd := WinExist("ModernUI.ahk ahk_class AutoHotkey")
	DetectHiddenWindows prev
	if hwnd
		RevUIHwnd := hwnd
	return hwnd
}

Rev_LaunchOrConnectUI() {
	global exe_path64, RevUIHwnd
	Rev_InitUIIni()
	if Rev_FindUI() {
		SetTimer(Rev_SendFullState, -80)
		return
	}
	uiScript := A_WorkingDir "\submacros\ModernUI.ahk"
	if FileExist(uiScript) {
		Run '"' exe_path64 '" /script "' uiScript '" "' A_ScriptHwnd '"'
	}
}

Rev_SendIPC(jsonStr) {
	global RevUIHwnd
	hwnd := (IsSet(RevUIHwnd) && RevUIHwnd && DllCall("user32\IsWindow", "Ptr", RevUIHwnd, "Int")) ? RevUIHwnd : Rev_FindUI()
	if !hwnd
		return 0
	buf := Buffer((StrLen(jsonStr) + 1) * 2, 0)
	StrPut(jsonStr, buf, "UTF-16")
	cds := Buffer(3 * A_PtrSize, 0)
	NumPut("UPtr", 0x5256, "UPtr", buf.Size, "Ptr", buf.Ptr, cds)
	res := 0
	; SendMessageTimeoutW: SMTO_ABORTIFHUNG (0x2), 50ms timeout (never stall macro loops)
	DllCall("user32\SendMessageTimeoutW"
		, "Ptr", hwnd
		, "UInt", 0x004A
		, "UPtr", A_ScriptHwnd
		, "Ptr", cds.Ptr
		, "UInt", 0x2
		, "UInt", 50
		, "UPtr*", &res
		, "Ptr")
	return res
}

Rev_OnIPC(lParam) {
	lpData := NumGet(lParam + 2 * A_PtrSize, "Ptr")
	if !lpData
		return 0
	msg := StrGet(lpData, "UTF-16")
	SetTimer(() => Rev_HandleCommand(msg), -1)
	return 1
}

Rev_GetSectionKeys() {
	static sk := Map(
		"Settings", [
			"GuiTheme", "AlwaysOnTop", "MoveSpeedNum", "MoveMethod", "SprinklerType",
			"ConvertBalloon", "ConvertMins", "DisableToolUse", "AnnounceGuidingStar",
			"NewWalk", "HiveSlot", "HiveBees", "PrivServer",
			"FallbackServer1", "FallbackServer2", "FallbackServer3",
			"ReconnectMethod", "ClaimMethod", "ReconnectInterval", "ReconnectHour", "ReconnectMin",
			"PublicFallback", "GuiTransparency", "BuffDetectReset",
			"ClickCount", "ClickDelay", "ClickMode", "ClickDuration", "KeyDelay",
			"StartHotkey", "PauseHotkey", "StopHotkey", "AutoClickerHotkey", "TimersHotkey", "DebugHotkey",
			"ShowOnPause", "IgnoreIncorrectRobloxSettings", "FDCWarn", "priorityListNumeric",
			"HideErrors"
		],
		"Status", [
			"StatusLogReverse", "DiscordMode", "DiscordCheck", "Webhook", "BotToken",
			"MainChannelCheck", "MainChannelID", "ReportChannelCheck", "ReportChannelID",
			"ssCheck", "ssDebugging", "CriticalSSCheck", "AmuletSSCheck", "MachineSSCheck",
			"BalloonSSCheck", "ViciousSSCheck", "DeathSSCheck", "PlanterSSCheck", "HoneySSCheck",
			"criticalCheck", "discordUID", "discordUIDCommands",
			"CriticalErrorPingCheck", "DisconnectPingCheck", "GameFrozenPingCheck",
			"PhantomPingCheck", "UnexpectedDeathPingCheck", "EmergencyBalloonPingCheck",
			"commandPrefix", "NightAnnouncementCheck", "NightAnnouncementName",
			"NightAnnouncementPingID", "NightAnnouncementWebhook",
			"DebugLogEnabled", "HoneyUpdateSSCheck"
		],
		"Gather", [
			"FieldName1", "FieldName2", "FieldName3",
			"FieldPattern1", "FieldPattern2", "FieldPattern3",
			"FieldPatternSize1", "FieldPatternSize2", "FieldPatternSize3",
			"FieldPatternReps1", "FieldPatternReps2", "FieldPatternReps3",
			"FieldPatternShift1", "FieldPatternShift2", "FieldPatternShift3",
			"FieldPatternInvertFB1", "FieldPatternInvertFB2", "FieldPatternInvertFB3",
			"FieldPatternInvertLR1", "FieldPatternInvertLR2", "FieldPatternInvertLR3",
			"FieldUntilMins1", "FieldUntilMins2", "FieldUntilMins3",
			"FieldUntilPack1", "FieldUntilPack2", "FieldUntilPack3",
			"FieldReturnType1", "FieldReturnType2", "FieldReturnType3",
			"FieldSprinklerLoc1", "FieldSprinklerLoc2", "FieldSprinklerLoc3",
			"FieldSprinklerDist1", "FieldSprinklerDist2", "FieldSprinklerDist3",
			"FieldRotateDirection1", "FieldRotateDirection2", "FieldRotateDirection3",
			"FieldRotateTimes1", "FieldRotateTimes2", "FieldRotateTimes3",
			"FieldDriftCheck1", "FieldDriftCheck2", "FieldDriftCheck3",
			"CurrentFieldNum"
		],
		"Collect", [
			"ClockCheck", "MondoBuffCheck", "MondoAction", "MondoLootDirection", "MondoSecs",
			"AntPassCheck", "AntPassBuyCheck", "AntPassAction", "RoboPassCheck", "HoneystormCheck",
			"HoneyDisCheck", "TreatDisCheck", "BlueberryDisCheck", "StrawberryDisCheck",
			"CoconutDisCheck", "RoyalJellyDisCheck", "GlueDisCheck",
			"BeesmasGatherInterruptCheck", "StockingsCheck", "WreathCheck", "FeastCheck",
			"RBPDelevelCheck", "GingerbreadCheck", "SnowMachineCheck", "CandlesCheck",
			"SamovarCheck", "LidArtCheck", "GummyBeaconCheck",
			"MonsterRespawnTime", "BugrunInterruptCheck",
			"BugrunLadybugsCheck", "BugrunLadybugsLoot",
			"BugrunRhinoBeetlesCheck", "BugrunRhinoBeetlesLoot",
			"BugrunSpiderCheck", "BugrunSpiderLoot",
			"BugrunMantisCheck", "BugrunMantisLoot",
			"BugrunScorpionsCheck", "BugrunScorpionsLoot",
			"BugrunWerewolfCheck", "BugrunWerewolfLoot",
			"TunnelBearCheck", "TunnelBearBabyCheck",
			"KingBeetleCheck", "KingBeetleBabyCheck", "KingBeetleAmuletMode",
			"InputSnailHealth", "SnailTime", "InputChickHealth", "ChickLevel", "ChickTime",
			"StumpSnailCheck", "ShellAmuletMode", "CommandoCheck", "CocoCrabCheck",
			"StingerCheck", "StingerPepperCheck", "StingerMountainTopCheck", "StingerRoseCheck",
			"StingerCactusCheck", "StingerSpiderCheck", "StingerCloverCheck", "StingerDailyBonusCheck",
			"NormalMemoryMatchCheck", "MegaMemoryMatchCheck", "ExtremeMemoryMatchCheck",
			"NightMemoryMatchCheck", "WinterMemoryMatchCheck", "MemoryMatchInterruptCheck",
			"MicroConverterMatchIgnore", "SunflowerSeedMatchIgnore", "JellyBeanMatchIgnore",
			"RoyalJellyMatchIgnore", "TicketMatchIgnore", "CyanTrimMatchIgnore", "OilMatchIgnore",
			"StrawberryMatchIgnore", "CoconutMatchIgnore", "TropicalDrinkMatchIgnore",
			"RedExtractMatchIgnore", "MagicBeanMatchIgnore", "PineappleMatchIgnore",
			"StarJellyMatchIgnore", "EnzymeMatchIgnore", "BlueExtractMatchIgnore",
			"GumdropMatchIgnore", "FieldDiceMatchIgnore", "MoonCharmMatchIgnore",
			"BlueberryMatchIgnore", "GlitterMatchIgnore", "StingerMatchIgnore",
			"TreatMatchIgnore", "GlueMatchIgnore", "CloudVialMatchIgnore",
			"SoftWaxMatchIgnore", "HardWaxMatchIgnore", "SwirledWaxMatchIgnore",
			"NightBellMatchIgnore", "HoneysuckleMatchIgnore", "SuperSmoothieMatchIgnore",
			"SmoothDiceMatchIgnore", "NeonberryMatchIgnore", "GingerbreadMatchIgnore",
			"SilverEggMatchIgnore", "GoldEggMatchIgnore", "DiamondEggMatchIgnore",
			"StickerPrinterCheck", "StickerPrinterEgg"
		],
		"Shrine", [
			"ShrineCheck", "ShrineAmount1", "ShrineAmount2",
			"ShrineItem1", "ShrineItem2", "ShrineIndex1", "ShrineIndex2", "ShrineRot"
		],
		"Blender", [
			"BlenderRot", "BlenderCheck", "TimerInterval",
			"BlenderItem1", "BlenderItem2", "BlenderItem3",
			"BlenderAmount1", "BlenderAmount2", "BlenderAmount3",
			"BlenderIndex1", "BlenderIndex2", "BlenderIndex3",
			"BlenderTime1", "BlenderTime2", "BlenderTime3",
			"BlenderCount1", "BlenderCount2", "BlenderCount3"
		],
		"Boost", [
			"FieldBooster1", "FieldBooster2", "FieldBooster3", "BoostChaserCheck", "FieldBoosterMins",
			"HotbarWhile2", "HotbarWhile3", "HotbarWhile4", "HotbarWhile5", "HotbarWhile6", "HotbarWhile7",
			"HotbarTime2", "HotbarTime3", "HotbarTime4", "HotbarTime5", "HotbarTime6", "HotbarTime7",
			"HotbarMax2", "HotbarMax3", "HotbarMax4", "HotbarMax5", "HotbarMax6", "HotbarMax7",
			"AutoFieldBoostActive", "AutoFieldBoostRefresh",
			"AFBDiceEnable", "AFBGlitterEnable", "AFBFieldEnable",
			"AFBDiceHotbar", "AFBGlitterHotbar",
			"AFBDiceLimitEnable", "AFBGlitterLimitEnable", "AFBHoursLimitEnable",
			"AFBDiceLimit", "AFBGlitterLimit", "AFBHoursLimit",
			"BlueFlowerBoosterCheck", "BambooBoosterCheck", "PineTreeBoosterCheck",
			"DandelionBoosterCheck", "SunflowerBoosterCheck", "CloverBoosterCheck",
			"SpiderBoosterCheck", "PineappleBoosterCheck", "CactusBoosterCheck",
			"PumpkinBoosterCheck", "MushroomBoosterCheck", "StrawberryBoosterCheck",
			"RoseBoosterCheck", "PepperBoosterCheck", "StumpBoosterCheck", "CoconutBoosterCheck",
			"StickerStackCheck", "StickerStackItem", "StickerStackMode", "StickerStackTimer",
			"StickerStackHive", "StickerStackCub", "StickerStackVoucher"
		],
		"Quests", [
			"QuestGatherMins", "QuestGatherReturnBy", "QuestBoostCheck",
			"PolarQuestCheck", "PolarQuestGatherInterruptCheck",
			"HoneyQuestCheck", "BlackQuestCheck", "BrownQuestCheck",
			"BuckoQuestCheck", "BuckoQuestGatherInterruptCheck",
			"RileyQuestCheck", "RileyQuestGatherInterruptCheck"
		],
		"Planters", [
			"PlanterMode", "nPreset", "MaxAllowedPlanters",
			"n1priority", "n2priority", "n3priority", "n4priority", "n5priority",
			"n1minPercent", "n2minPercent", "n3minPercent", "n4minPercent", "n5minPercent",
			"HarvestInterval", "AutomaticHarvestInterval", "HarvestFullGrown",
			"GotoPlanterField", "GatherFieldSipping", "ConvertFullBagHarvest", "GatherPlanterLoot",
			"PlasticPlanterCheck", "CandyPlanterCheck", "BlueClayPlanterCheck", "RedClayPlanterCheck",
			"TackyPlanterCheck", "PesticidePlanterCheck", "HeatTreatedPlanterCheck", "HydroponicPlanterCheck",
			"PetalPlanterCheck", "PaperPlanterCheck", "TicketPlanterCheck", "PlanterOfPlentyCheck",
			"BambooFieldCheck", "BlueFlowerFieldCheck", "CactusFieldCheck", "CloverFieldCheck",
			"CoconutFieldCheck", "DandelionFieldCheck", "MountainTopFieldCheck", "MushroomFieldCheck",
			"PepperFieldCheck", "PineTreeFieldCheck", "PineappleFieldCheck", "PumpkinFieldCheck",
			"RoseFieldCheck", "SpiderFieldCheck", "StrawberryFieldCheck", "StumpFieldCheck", "SunflowerFieldCheck",
			"MPlanterGatherA", "MPlanterGather1", "MPlanterGather2", "MPlanterGather3",
			"MPuffModeA", "MPuffMode1", "MPuffMode2", "MPuffMode3",
			"MConvertFullBagHarvest", "MGatherPlanterLoot", "MHarvestInterval",
			"PlanterManualCycle1", "PlanterManualCycle2", "PlanterManualCycle3"
		]
	)
	return sk
}

Rev_GetKeySection(key) {
	static revMap := 0
	if !revMap {
		revMap := Map()
		revMap.CaseSense := 0
		for sec, keys in Rev_GetSectionKeys() {
			for k in keys
				revMap[k] := sec
		}
	}
	return revMap.Has(key) ? revMap[key] : ""
}

Rev_GetPresetsList() {
	list := ["Default"]
	dir := A_WorkingDir "\settings\presets"
	if FileExist(dir) {
		Loop Files dir "\*.ini" {
			name := StrReplace(A_LoopFileName, ".ini")
			if (name != "Default")
				list.Push(name)
		}
	}
	return list
}

Rev_BuildStatsObj() {
	global
	local rundelta := 0, gatherdelta := 0, convertdelta := 0
	if (MacroState = 2) {
		rundelta := (nowUnix() - MacroStartTime)
		if (GatherStartTime > 0)
			gatherdelta := (nowUnix() - GatherStartTime)
		if (ConvertStartTime > 0)
			convertdelta := (nowUnix() - ConvertStartTime)
	}
	return Map(
		"total", Map(
			"runtime", DurationFromSeconds(TotalRuntime + rundelta),
			"gather", DurationFromSeconds(TotalGatherTime + gatherdelta),
			"convert", DurationFromSeconds(TotalConvertTime + convertdelta),
			"viciousKills", TotalViciousKills,
			"bossKills", TotalBossKills,
			"bugKills", TotalBugKills,
			"plantersCollected", TotalPlantersCollected,
			"questsComplete", TotalQuestsComplete,
			"disconnects", TotalDisconnects
		),
		"session", Map(
			"runtime", DurationFromSeconds(SessionRuntime + rundelta),
			"gather", DurationFromSeconds(SessionGatherTime + gatherdelta),
			"convert", DurationFromSeconds(SessionConvertTime + convertdelta),
			"viciousKills", SessionViciousKills,
			"bossKills", SessionBossKills,
			"bugKills", SessionBugKills,
			"plantersCollected", SessionPlantersCollected,
			"questsComplete", SessionQuestsComplete,
			"disconnects", SessionDisconnects
		)
	)
}

Rev_BuildPlantersLive() {
	global
	local arr := [], i, maxC
	Loop 3 {
		i := A_Index
		maxC := 9
		try maxC := MSlot%i%MaxCycle
		arr.Push(Map(
			"slot", i,
			"name", PlanterName%i%,
			"field", PlanterField%i%,
			"harvestTime", PlanterHarvestTime%i%,
			"nectar", PlanterNectar%i%,
			"estPercent", PlanterEstPercent%i%,
			"glitter", PlanterGlitter%i%,
			"harvestNow", PlanterHarvestNow%i%,
			"harvestFull", PlanterHarvestFull%i%,
			"manualCycle", PlanterManualCycle%i%,
			"maxCycle", maxC
		))
	}
	return arr
}

Rev_BuildManualPlanters() {
	global
	local slots := [], i, j, cycles
	Loop 3 {
		i := A_Index
		cycles := []
		Loop 9 {
			j := A_Index
			cycles.Push(Map(
				"planter", MSlot%i%Cycle%j%Planter,
				"field", MSlot%i%Cycle%j%Field,
				"glitter", MSlot%i%Cycle%j%Glitter,
				"autoFull", MSlot%i%Cycle%j%AutoFull
			))
		}
		slots.Push(cycles)
	}
	return slots
}

Rev_GetFullState() {
	global
	local cfg := Map(), sec, keys, k
	for sec, keys in Rev_GetSectionKeys() {
		for k in keys {
			try cfg[k] := %k%
			catch
				cfg[k] := ""
		}
	}

	local statusLogLines := []
	local rawLog := ""
	try rawLog := MainGui["statuslog"].Text
	Loop Parse rawLog, "`n", "`r" {
		if (A_LoopField != "")
			statusLogLines.Push(A_LoopField)
	}

	local curStateStr := "Ready"
	try {
		curStateStr := MainGui["state"].Text
		if (curStateStr = "Startup: UI" && MacroState = 0)
			curStateStr := "Ready"
	}

	local detectedRbx := "Unknown"
	try detectedRbx := MainGui["DetectedApplicationText"].Text

	local uiIni := A_WorkingDir "\settings\modern_ui.ini"
	local uiTheme := "dark", uiAccent := "blue"
	try uiTheme := IniRead(uiIni, "UI", "Theme", "dark")
	try uiAccent := IniRead(uiIni, "UI", "Accent", "blue")

	local blenderList := ["RedExtract", "BlueExtract", "Enzymes", "Oil", "Glue", "TropicalDrink", "Gumdrops",
		"MoonCharms", "Glitter", "StarJelly", "PurplePotion", "SoftWax", "HardWax", "SwirledWax",
		"CausticWax", "FieldDice", "SmoothDice", "LoadedDice", "SuperSmoothie", "Turpentine"]
	local shrineList := ["RedExtract", "BlueExtract", "BlueBerry", "Pineapple", "StrawBerry",
		"Sunflower", "Enzymes", "Oil", "Glue", "TropicalDrink", "Gumdrops", "MoonCharms",
		"Glitter", "StarJelly", "PurplePotion", "CloudVial", "AntPass", "SoftWax",
		"HardWax", "SwirledWax", "CausticWax", "FieldDice", "SmoothDice", "LoadedDice", "Turpentine"]

	local latestV := VersionID

	return Map(
		"type", "fullState",
		"runtime", Map(
			"macroState", MacroState,
			"locked", IsSet(Rev_Locked) ? Rev_Locked : 0,
			"state", IsSet(state) ? state : "Startup",
			"objective", IsSet(objective) ? objective : "UI",
			"stateString", curStateStr,
			"statusLog", statusLogLines,
			"currentField", IsSet(CurrentField) ? CurrentField : FieldName1,
			"currentFieldNum", CurrentFieldNum,
			"versionID", VersionID,
			"revVersionID", IsSet(RevVersionID) ? RevVersionID : "1.0.0",
			"latestVer", latestV,
			"detectedRoblox", detectedRbx,
			"beesmasActive", 0,
			"activePreset", IsSet(Rev_ActivePreset) ? Rev_ActivePreset : "Default",
			"presets", Rev_GetPresetsList(),
			"nowUnix", nowUnix()
		),
		"lists", Map(
			"fields", fieldnamelist,
			"patterns", patternlist,
			"hotbarWhile", hotbarwhilelist,
			"blenderItems", blenderList,
			"shrineItems", shrineList,
			"priorityNames", defaultPriorityList
		),
		"stats", Rev_BuildStatsObj(),
		"quests", Map(
			"polar", StrReplace(PolarQuestProgress, "|", "`n"),
			"honey", StrReplace(HoneyQuestProgress, "|", "`n"),
			"black", StrReplace(BlackQuestProgress, "|", "`n"),
			"brown", StrReplace(BrownQuestProgress, "|", "`n"),
			"bucko", StrReplace(BuckoQuestProgress, "|", "`n"),
			"riley", StrReplace(RileyQuestProgress, "|", "`n")
		),
		"plantersLive", Rev_BuildPlantersLive(),
		"manualPlanters", Rev_BuildManualPlanters(),
		"ui", Map("theme", uiTheme, "accent", uiAccent),
		"config", cfg
	)
}

Rev_SendFullState() {
	try {
		payload := JSON.stringify(Rev_GetFullState(), 0)
		Rev_SendIPC(payload)
	}
}

Rev_NotifyStatus(stateStr, logText) {
	global MacroState, Rev_Locked, CurrentField, CurrentFieldNum
	try {
		if (stateStr = "Startup: UI" && MacroState = 0)
			stateStr := "Ready"
		lines := []
		Loop Parse logText, "`n", "`r" {
			if (A_LoopField != "")
				lines.Push(A_LoopField)
		}
		msg := Map(
			"type", "statusUpdate",
			"macroState", MacroState,
			"locked", IsSet(Rev_Locked) ? Rev_Locked : 0,
			"stateString", stateStr,
			"statusLog", lines,
			"currentField", IsSet(CurrentField) ? CurrentField : "",
			"currentFieldNum", CurrentFieldNum,
			"nowUnix", nowUnix()
		)
		Rev_SendIPC(JSON.stringify(msg, 0))
	}
}

Rev_NotifyStats() {
	global Rev_LastPushTick, MacroState
	try {
		if !IsSet(Rev_LastPushTick)
			Rev_LastPushTick := 0
		if (A_TickCount - Rev_LastPushTick < 2500)
			return
		Rev_LastPushTick := A_TickCount
		msg := Map(
			"type", "statsUpdate",
			"macroState", MacroState,
			"stats", Rev_BuildStatsObj(),
			"plantersLive", Rev_BuildPlantersLive(),
			"quests", Map(
				"polar", StrReplace(PolarQuestProgress, "|", "`n"),
				"honey", StrReplace(HoneyQuestProgress, "|", "`n"),
				"black", StrReplace(BlackQuestProgress, "|", "`n"),
				"brown", StrReplace(BrownQuestProgress, "|", "`n"),
				"bucko", StrReplace(BuckoQuestProgress, "|", "`n"),
				"riley", StrReplace(RileyQuestProgress, "|", "`n")
			),
			"nowUnix", nowUnix()
		)
		Rev_SendIPC(JSON.stringify(msg, 0))
	}
}

Rev_NotifyLock(lock) {
	global Rev_Locked, MacroState
	Rev_Locked := lock
	try {
		msg := Map("type", "lockUpdate", "locked", lock, "macroState", MacroState)
		Rev_SendIPC(JSON.stringify(msg, 0))
	}
}

Rev_GetIntEnum() {
	static intIdx := 0
	if !intIdx {
		#IncludeAgain "%A_ScriptDir%\..\lib\enum\EnumInt.ahk"
		intIdx := Map()
		intIdx.CaseSense := 0
		for i, name in arr
			intIdx[name] := i
	}
	return intIdx
}

Rev_GetStrEnum() {
	static strIdx := 0
	if !strIdx {
		#IncludeAgain "%A_ScriptDir%\..\lib\enum\EnumStr.ahk"
		strIdx := Map()
		strIdx.CaseSense := 0
		for i, name in arr
			strIdx[name] := i
	}
	return strIdx
}

Rev_NotifyDiscordSubmacro(key, val, isStr := 0) {
	intIdx := Rev_GetIntEnum()
	strIdx := Rev_GetStrEnum()
	prev := A_DetectHiddenWindows
	DetectHiddenWindows 1
	if (hwnd := WinExist("Status.ahk ahk_class AutoHotkey")) {
		if (!isStr && intIdx.Has(key)) {
			try PostMessage(0x5552, intIdx[key], IsNumber(val) ? Integer(val) : 0, , hwnd)
		} else if (isStr && strIdx.Has(key)) {
			try PostMessage(0x5553, strIdx[key], 7, , hwnd)
		}
	}
	DetectHiddenWindows prev
}

Rev_SyncControl(key, val) {
	global MainGui
	try {
		ctrl := MainGui[key]
		t := ctrl.Type
		if (t = "DDL" || t = "ComboBox" || t = "Text")
			ctrl.Text := String(val)
		else if (t = "CheckBox" || t = "UpDown" || t = "Slider" || t = "Edit")
			ctrl.Value := val
	}
}

Rev_ApplySetting(key, val, extra := "") {
	global
	local sec := Rev_GetKeySection(key), m, k, isStr

	; Handle Manual Planter matrix keys: MSlot{1-3}Cycle{1-9}{Planter|Field|Glitter|AutoFull}
	if RegExMatch(key, "^MSlot([1-3])Cycle([1-9])(Planter|Field|Glitter|AutoFull)$", &m) {
		local si := Integer(m[1]), ci := Integer(m[2]), prop := m[3]
		%key% := val
		Rev_SyncControl(key, val)
		if (prop = "Glitter")
			val := Integer(val) ? 1 : 0
		IniWrite(val, "settings\manual_planters.ini", "Slot " si, key)
		try mp_SaveConfig()
		return
	}

	if (sec = "")
		return

	; Special handlers with Natro side-effects
	if (key = "FieldName1" || key = "FieldName2" || key = "FieldName3") {
		local idx := Integer(SubStr(key, -1))
		%key% := val
		try MainGui[key].Text := val
		IniWrite(val, "settings\nm_config.ini", "Gather", key)
		if (extra != "noDefaults" && val != "None")
			try nm_FieldDefaults(idx)
		if (idx = 1) {
			CurrentFieldNum := 1
			IniWrite(1, "settings\nm_config.ini", "Gather", "CurrentFieldNum")
			CurrentField := FieldName1
			try MainGui["CurrentField"].Text := FieldName1
		} else if (idx = 2) {
			try nm_FieldSelect2()
		} else if (idx = 3) {
			try nm_FieldSelect3()
		}
		return
	}

	if RegExMatch(key, "^FieldPatternSize([1-3])$", &m) {
		static sizeMap := Map("XS", 1, "S", 2, "M", 3, "L", 4, "XL", 5)
		local idx := m[1]
		%key% := val
		try MainGui[key].Text := val
		if sizeMap.Has(val)
			try MainGui[key "UpDown"].Value := sizeMap[val]
		IniWrite(val, "settings\nm_config.ini", "Gather", key)
		return
	}

	if RegExMatch(key, "^FieldUntilPack([1-3])$", &m) {
		local idx := m[1], v := Max(5, Min(100, Round(Integer(val) / 5) * 5))
		%key% := v
		try MainGui[key].Text := v
		try MainGui[key "UpDown"].Value := v // 5
		IniWrite(v, "settings\nm_config.ini", "Gather", key)
		return
	}

	if (key = "PlanterMode") {
		PlanterMode := Max(0, Min(2, Integer(val)))
		try MainGui["PlanterMode"].Value := PlanterMode
		try ba_planterSwitch()
		return
	}

	if (key = "nPreset" || key = "NPreset") {
		NPreset := val
		try MainGui["NPreset"].Text := val
		IniWrite(val, "settings\nm_config.ini", "Planters", "NPreset")
		switch val, 0 {
			case "Blue":
				n1priority := "Comforting", n2priority := "Motivating", n3priority := "Satisfying", n4priority := "Refreshing", n5priority := "Invigorating"
				n1minPercent := 70, n2minPercent := 80, n3minPercent := 80, n4minPercent := 80, n5minPercent := 40
			case "Red":
				n1priority := "Invigorating", n2priority := "Refreshing", n3priority := "Motivating", n4priority := "Satisfying", n5priority := "Comforting"
				n1minPercent := 70, n2minPercent := 80, n3minPercent := 80, n4minPercent := 80, n5minPercent := 40
			case "White":
				n1priority := "Satisfying", n2priority := "Motivating", n3priority := "Refreshing", n4priority := "Comforting", n5priority := "Invigorating"
				n1minPercent := 70, n2minPercent := 80, n3minPercent := 80, n4minPercent := 80, n5minPercent := 40
		}
		Loop 5 {
			try MainGui["N" A_Index "priority"].Text := n%A_Index%priority
			try MainGui["N" A_Index "minPercent"].Text := n%A_Index%minPercent
			try MainGui["N" A_Index "minPercentUpDown"].Value := n%A_Index%minPercent // 10
			IniWrite(n%A_Index%priority, "settings\nm_config.ini", "Planters", "n" A_Index "priority")
			IniWrite(n%A_Index%minPercent, "settings\nm_config.ini", "Planters", "n" A_Index "minPercent")
		}
		return
	}

	if RegExMatch(key, "^[nN]([1-5])priority$", &m) {
		local idx := Integer(m[1]), oldVal := n%idx%priority
		; Swap if another slot already has val (unless val = None)
		if (val != "None") {
			Loop 5 {
				if (A_Index != idx && n%A_Index%priority = val) {
					n%A_Index%priority := oldVal
					try MainGui["N" A_Index "priority"].Text := oldVal
					IniWrite(oldVal, "settings\nm_config.ini", "Planters", "n" A_Index "priority")
				}
			}
		}
		n%idx%priority := val
		try MainGui["N" idx "priority"].Text := val
		IniWrite(val, "settings\nm_config.ini", "Planters", "n" idx "priority")
		NPreset := "Custom"
		try MainGui["NPreset"].Text := "Custom"
		IniWrite("Custom", "settings\nm_config.ini", "Planters", "NPreset")
		return
	}

	if RegExMatch(key, "^[nN]([1-5])minPercent$", &m) {
		local idx := Integer(m[1]), v := Max(10, Min(90, Round(Integer(val) / 10) * 10))
		n%idx%minPercent := v
		try MainGui["N" idx "minPercent"].Text := v
		try MainGui["N" idx "minPercentUpDown"].Value := v // 10
		IniWrite(v, "settings\nm_config.ini", "Planters", "n" idx "minPercent")
		NPreset := "Custom"
		try MainGui["NPreset"].Text := "Custom"
		IniWrite("Custom", "settings\nm_config.ini", "Planters", "NPreset")
		return
	}

	if (key = "AutomaticHarvestInterval") {
		AutomaticHarvestInterval := Integer(val) ? 1 : 0
		if (AutomaticHarvestInterval = 1) {
			HarvestFullGrown := 0
			try MainGui["HarvestFullGrown"].Value := 0
			IniWrite(0, "settings\nm_config.ini", "Planters", "HarvestFullGrown")
		}
		try MainGui["AutomaticHarvestInterval"].Value := AutomaticHarvestInterval
		IniWrite(AutomaticHarvestInterval, "settings\nm_config.ini", "Planters", "AutomaticHarvestInterval")
		return
	}

	if (key = "HarvestFullGrown") {
		HarvestFullGrown := Integer(val) ? 1 : 0
		if (HarvestFullGrown = 1) {
			AutomaticHarvestInterval := 0
			try MainGui["AutomaticHarvestInterval"].Value := 0
			IniWrite(0, "settings\nm_config.ini", "Planters", "AutomaticHarvestInterval")
		}
		try MainGui["HarvestFullGrown"].Value := HarvestFullGrown
		IniWrite(HarvestFullGrown, "settings\nm_config.ini", "Planters", "HarvestFullGrown")
		return
	}

	if (key = "MPuffModeA") {
		MPuffModeA := Integer(val) ? 1 : 0
		MPuffMode1 := MPuffMode2 := MPuffMode3 := MPuffModeA
		for k in ["MPuffModeA", "MPuffMode1", "MPuffMode2", "MPuffMode3"] {
			try MainGui[k].Value := MPuffModeA
			IniWrite(MPuffModeA, "settings\nm_config.ini", "Planters", k)
		}
		return
	}

	if (key = "MPlanterGatherA") {
		MPlanterGatherA := Integer(val) ? 1 : 0
		MPlanterGather1 := MPlanterGather2 := MPlanterGather3 := MPlanterGatherA
		for k in ["MPlanterGatherA", "MPlanterGather1", "MPlanterGather2", "MPlanterGather3"] {
			try MainGui[k].Value := MPlanterGatherA
			IniWrite(MPlanterGatherA, "settings\nm_config.ini", "Planters", k)
		}
		return
	}

	if (key = "KeyDelay") {
		KeyDelay := Max(0, Min(9999, Integer(val)))
		try MainGui["KeyDelay"].Value := KeyDelay
		SetKeyDelay 100 + KeyDelay
		IniWrite(KeyDelay, "settings\nm_config.ini", "Settings", "KeyDelay")
		return
	}

	if (key = "AlwaysOnTop") {
		AlwaysOnTop := Integer(val) ? 1 : 0
		try MainGui["AlwaysOnTop"].Value := AlwaysOnTop
		IniWrite(AlwaysOnTop, "settings\nm_config.ini", "Settings", "AlwaysOnTop")
		Rev_SendIPC(JSON.stringify(Map("type", "windowProp", "alwaysOnTop", AlwaysOnTop), 0))
		return
	}

	if (key = "GuiTransparency") {
		GuiTransparency := Max(0, Min(70, Integer(val)))
		try MainGui["GuiTransparency"].Text := GuiTransparency
		try MainGui["GuiTransparencyUpDown"].Value := GuiTransparency // 5
		IniWrite(GuiTransparency, "settings\nm_config.ini", "Settings", "GuiTransparency")
		Rev_SendIPC(JSON.stringify(Map("type", "windowProp", "transparency", GuiTransparency), 0))
		return
	}

	if (key = "StatusLogReverse") {
		StatusLogReverse := Integer(val) ? 1 : 0
		try MainGui["StatusLogReverse"].Value := StatusLogReverse
		IniWrite(StatusLogReverse, "settings\nm_config.ini", "Status", "StatusLogReverse")
		nm_setStatus("GUI", StatusLogReverse ? "Status Log Reversed" : "Status Log NOT Reversed")
		return
	}

	if (key = "AutoFieldBoostActive") {
		AutoFieldBoostActive := Integer(val) ? 1 : 0
		try MainGui["AutoFieldBoostButton"].Text := AutoFieldBoostActive ? "Auto Field Boost`n[ON]" : "Auto Field Boost`n[OFF]"
		IniWrite(AutoFieldBoostActive, "settings\nm_config.ini", "Boost", "AutoFieldBoostActive")
		return
	}

	if (key = "BugrunSelectAll") {
		local v := Integer(val) ? 1 : 0
		for k in ["BugrunLadybugsCheck","BugrunRhinoBeetlesCheck","BugrunSpiderCheck","BugrunMantisCheck","BugrunScorpionsCheck","BugrunWerewolfCheck"] {
			%k% := v
			try MainGui[k].Value := v
			IniWrite(v, "settings\nm_config.ini", "Collect", k)
		}
		return
	}

	if (key = "MoveSpeedNum") {
		if IsNumber(val) {
			MoveSpeedNum := Max(10, Min(100, Number(val)))
			try MainGui["MoveSpeedNum"].Value := MoveSpeedNum
			IniWrite(MoveSpeedNum, "settings\nm_config.ini", "Settings", "MoveSpeedNum")
		}
		return
	}

	if (key = "HiveSlot") {
		HiveSlot := Max(1, Min(6, Integer(val)))
		try MainGui["HiveSlot"].Value := HiveSlot
		IniWrite(HiveSlot, "settings\nm_config.ini", "Settings", "HiveSlot")
		return
	}

	if (key = "HiveBees") {
		HiveBees := Max(1, Min(50, Integer(val)))
		try MainGui["HiveBees"].Value := HiveBees
		IniWrite(HiveBees, "settings\nm_config.ini", "Settings", "HiveBees")
		return
	}

	; Generic setting update
	%key% := val
	Rev_SyncControl(key, val)
	IniWrite(val, "settings\nm_config.ini", sec, key)

	; Propagate Discord/Status changes live to Status.ahk
	if (sec = "Status") {
		isStr := (key = "Webhook" || key = "BotToken" || key = "MainChannelID" || key = "ReportChannelID"
			|| key = "discordUID" || key = "discordUIDCommands" || key = "commandPrefix"
			|| key = "NightAnnouncementName" || key = "NightAnnouncementPingID" || key = "NightAnnouncementWebhook")
		Rev_NotifyDiscordSubmacro(key, val, isStr)
	}
}

Rev_SetHotkey(hkVar, newKey) {
	global
	local sc, vName, l, fn
	static validVars := Map(
		"StartHotkey", "Start",
		"PauseHotkey", "Pause",
		"StopHotkey", "Stop",
		"AutoClickerHotkey", "AutoClicker",
		"TimersHotkey", "Timers",
		"DebugHotkey", "Debug"
	)
	if !validVars.Has(hkVar) || !newKey
		return
	; Check not reserved or duplicate
	try {
		sc := Format("sc{:03X}", GetKeySC(newKey))
		switch sc, 0 {
			case FwdKey,LeftKey,BackKey,RightKey,RotLeft,RotRight,RotUp,RotDown,ZoomIn,ZoomOut,SC_E,SC_R,SC_L,SC_Esc,SC_Enter,SC_LShift,SC_Space:
				Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "error", "msg", "Hotkey '" newKey "' is reserved by Roblox/macro controls."), 0))
				return
			case SC_1,"sc003","sc004","sc005","sc006","sc007","sc008":
				Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "error", "msg", "Hotkey '" newKey "' is reserved for hotbar slots."), 0))
				return
		}
	}
	for vName in validVars {
		if (vName != hkVar && %vName% = newKey) {
			Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "error", "msg", "Hotkey '" newKey "' is already assigned."), 0))
			return
		}
	}
	l := validVars[hkVar]
	fn := (l = "Pause") ? nm_Pause : (l = "Debug") ? nm_copyDebugLog : %l%
	try Hotkey(%hkVar%, fn, "Off")
	%hkVar% := newKey
	IniWrite(newKey, "settings\nm_config.ini", "Settings", hkVar)
	if (l != "Debug")
		try MainGui[l "Button"].Text := ((l = "Timers") ? " Show " : (l = "AutoClicker") ? "" : " ") l " (" newKey ")"
	try Hotkey(newKey, fn, (hkVar = "AutoClickerHotkey") ? "On T2" : "On")
}

Rev_HandleCommand(jsonStr) {
	global
	local data := 0, cmd, extra, item, val, slot, amt, idx, act, fld, dir, pName, pDir, pFile, presets, curIdx, nextIdx, nextName, ini, i, k, v, dk, dv, x, pn
	try data := JSON.parse(jsonStr)
	catch
		return

	if !(data is Map) || !data.Has("cmd")
		return

	cmd := data["cmd"]
	switch cmd {
		case "hello":
			if data.Has("hwnd")
				RevUIHwnd := Integer(data["hwnd"])
			Rev_SendFullState()

		case "getState":
			Rev_SendFullState()

		case "set":
			if (data.Has("key") && data.Has("value")) {
				extra := data.Has("extra") ? data["extra"] : ""
				Rev_ApplySetting(data["key"], data["value"], extra)
				Rev_SendFullState()
			}

		case "setBatch":
			if data.Has("items") && (data["items"] is Array) {
				for item in data["items"] {
					if (item is Map) && item.Has("key") && item.Has("value")
						Rev_ApplySetting(item["key"], item["value"], item.Has("extra") ? item["extra"] : "")
				}
				Rev_SendFullState()
			}

		case "setHotkey":
			if data.Has("key") && data.Has("value") {
				Rev_SetHotkey(data["key"], data["value"])
				Rev_SendFullState()
			}

		case "setPriority":
			if data.Has("value") {
				val := String(data["value"])
				if (StrLen(val) = 8) {
					priorityListNumeric := Integer(val)
					IniWrite(priorityListNumeric, "settings\nm_config.ini", "Settings", "priorityListNumeric")
					priorityList := []
					for x in StrSplit(val)
						priorityList.Push(defaultPriorityList[Integer(x)])
					Rev_SendFullState()
				}
			}

		case "setBlender":
			slot := Integer(data["slot"])
			if (slot >= 1 && slot <= 3) {
				item := data["item"]
				amt := Integer(data["amount"])
				idx := data["index"]
				BlenderItem%slot% := item
				BlenderAmount%slot% := (item = "None") ? 0 : amt
				BlenderIndex%slot% := (item = "None") ? 1 : idx
				if (item = "None")
					BlenderTime%slot% := 0
				IniWrite(BlenderItem%slot%, "settings\nm_config.ini", "Blender", "BlenderItem" slot)
				IniWrite(BlenderAmount%slot%, "settings\nm_config.ini", "Blender", "BlenderAmount" slot)
				IniWrite(BlenderIndex%slot%, "settings\nm_config.ini", "Blender", "BlenderIndex" slot)
				if (item = "None")
					IniWrite(0, "settings\nm_config.ini", "Blender", "BlenderTime" slot)
				try MainGui["BlenderAdd" slot].Text := (item = "None") ? "Add" : "Clear"
				try MainGui["BlenderData" slot].Text := "(" BlenderAmount%slot% ") [" ((BlenderIndex%slot% = "Infinite") ? "∞" : BlenderIndex%slot%) "]"
				Rev_SendFullState()
			}

		case "setShrine":
			slot := Integer(data["slot"])
			if (slot >= 1 && slot <= 2) {
				item := data["item"]
				amt := Integer(data["amount"])
				idx := data["index"]
				ShrineItem%slot% := item
				ShrineAmount%slot% := (item = "None") ? 0 : amt
				ShrineIndex%slot% := (item = "None") ? 1 : idx
				IniWrite(ShrineItem%slot%, "settings\nm_config.ini", "Shrine", "ShrineItem" slot)
				IniWrite(ShrineAmount%slot%, "settings\nm_config.ini", "Shrine", "ShrineAmount" slot)
				IniWrite(ShrineIndex%slot%, "settings\nm_config.ini", "Shrine", "ShrineIndex" slot)
				try MainGui["ShrineAdd" slot].Text := (item = "None") ? "Add" : "Clear"
				try MainGui["ShrineData" slot].Text := "(" ShrineAmount%slot% ") [" ((ShrineIndex%slot% = "Infinite") ? "∞" : ShrineIndex%slot%) "]"
				Rev_SendFullState()
			}

		case "planterAction":
			act := data["action"]
			slot := data.Has("slot") ? Integer(data["slot"]) : 0
			if (act = "harvestNow" && slot >= 1 && slot <= 3) {
				PlanterHarvestNow%slot% := 1
				IniWrite(1, "settings\nm_config.ini", "Planters", "PlanterHarvestNow" slot)
				Rev_SendFullState()
			} else if (act = "clear" && slot >= 1 && slot <= 3) {
				PlanterName%slot% := "None", PlanterField%slot% := "None"
				PlanterHarvestTime%slot% := 2147483647, PlanterNectar%slot% := "None"
				PlanterEstPercent%slot% := 0, PlanterGlitter%slot% := 0, PlanterHarvestNow%slot% := 0
				IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterName" slot)
				IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterField" slot)
				IniWrite(2147483647, "settings\nm_config.ini", "Planters", "PlanterHarvestTime" slot)
				IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterNectar" slot)
				IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterEstPercent" slot)
				IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterGlitter" slot)
				IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterHarvestNow" slot)
				Rev_SendFullState()
			} else if (act = "clearAll") {
				Loop 3 {
					PlanterName%A_Index% := "None", PlanterField%A_Index% := "None"
					PlanterHarvestTime%A_Index% := 2147483647, PlanterNectar%A_Index% := "None"
					PlanterEstPercent%A_Index% := 0, PlanterGlitter%A_Index% := 0, PlanterHarvestNow%A_Index% := 0
					IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterName" A_Index)
					IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterField" A_Index)
					IniWrite(2147483647, "settings\nm_config.ini", "Planters", "PlanterHarvestTime" A_Index)
					IniWrite("None", "settings\nm_config.ini", "Planters", "PlanterNectar" A_Index)
					IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterEstPercent" A_Index)
					IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterGlitter" A_Index)
					IniWrite(0, "settings\nm_config.ini", "Planters", "PlanterHarvestNow" A_Index)
				}
				Rev_SendFullState()
			} else if (act = "toggleTimers") {
				ba_showPlanterTimers()
			}

		case "fieldAction":
			act := data["action"]
			slot := data.Has("slot") ? Integer(data["slot"]) : 1
			if (act = "copy") {
				try nm_CopyGatherSettings(MainGui["CopyGather" slot])
				Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "info", "msg", "Copied Field " slot " settings to clipboard."), 0))
			} else if (act = "paste") {
				try nm_PasteGatherSettings(MainGui["PasteGather" slot])
				Rev_SendFullState()
				Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "success", "msg", "Pasted settings into Field " slot "."), 0))
			} else if (act = "saveDefault") {
				if (FieldName%slot% != "None") {
					FieldDefault[FieldName%slot%]["pattern"] := FieldPattern%slot%
					FieldDefault[FieldName%slot%]["size"] := FieldPatternSize%slot%
					FieldDefault[FieldName%slot%]["width"] := FieldPatternReps%slot%
					FieldDefault[FieldName%slot%]["shiftlock"] := FieldPatternShift%slot%
					FieldDefault[FieldName%slot%]["invertFB"] := FieldPatternInvertFB%slot%
					FieldDefault[FieldName%slot%]["invertLR"] := FieldPatternInvertLR%slot%
					FieldDefault[FieldName%slot%]["gathertime"] := FieldUntilMins%slot%
					FieldDefault[FieldName%slot%]["percent"] := FieldUntilPack%slot%
					FieldDefault[FieldName%slot%]["convert"] := FieldReturnType%slot%
					FieldDefault[FieldName%slot%]["sprinkler"] := FieldSprinklerLoc%slot%
					FieldDefault[FieldName%slot%]["distance"] := FieldSprinklerDist%slot%
					FieldDefault[FieldName%slot%]["camera"] := FieldRotateDirection%slot%
					FieldDefault[FieldName%slot%]["turns"] := FieldRotateTimes%slot%
					FieldDefault[FieldName%slot%]["drift"] := FieldDriftCheck%slot%
					for k, v in FieldDefault[FieldName%slot%]
						IniWrite(v, "settings\field_config.ini", FieldName%slot%, k)
					Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "success", "msg", "Saved defaults for " FieldName%slot% "."), 0))
				}
			} else if (act = "resetDefault") {
				fld := data.Has("field") ? data["field"] : "all"
				if (fld = "all") {
					for k, v in StandardFieldDefault {
						FieldDefault[k] := v.Clone()
						for dk, dv in v
							IniWrite(dv, "settings\field_config.ini", k, dk)
					}
					Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "info", "msg", "Reset all field defaults."), 0))
				} else if StandardFieldDefault.Has(fld) {
					FieldDefault[fld] := StandardFieldDefault[fld].Clone()
					for dk, dv in StandardFieldDefault[fld]
						IniWrite(dv, "settings\field_config.ini", fld, dk)
					Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "info", "msg", "Reset defaults for " fld "."), 0))
				}
				Rev_SendFullState()
			} else if (act = "cycleCurrent") {
				dir := data.Has("dir") ? Integer(data["dir"]) : 1
				if (dir < 0) {
					try nm_currentFieldUp()
				} else {
					try nm_currentFieldDown()
				}
				Rev_SendFullState()
			}

		case "preset":
			act := data["action"]
			pName := data.Has("name") ? RegExReplace(data["name"], "[^\w\s-]", "") : ""
			pDir := A_WorkingDir "\settings\presets"
			if !FileExist(pDir)
				try DirCreate(pDir)
			if (act = "save" && pName != "") {
				try FileCopy(A_WorkingDir "\settings\nm_config.ini", pDir "\" pName ".ini", 1)
				Rev_ActivePreset := pName
				IniWrite(pName, A_WorkingDir "\settings\modern_ui.ini", "UI", "ActivePreset")
				Rev_SendFullState()
				Rev_SendIPC(JSON.stringify(Map("type", "toast", "kind", "success", "msg", "Saved preset '" pName "'."), 0))
			} else if (act = "load" && pName != "") {
				pFile := pDir "\" pName ".ini"
				if FileExist(pFile) {
					; Save current preset first if Default
					try FileCopy(A_WorkingDir "\settings\nm_config.ini", pDir "\" Rev_ActivePreset ".ini", 1)
					try FileCopy(pFile, A_WorkingDir "\settings\nm_config.ini", 1)
					Rev_ActivePreset := pName
					IniWrite(pName, A_WorkingDir "\settings\modern_ui.ini", "UI", "ActivePreset")
					Reload
				}
			} else if (act = "cycle") {
				dir := data.Has("dir") ? Integer(data["dir"]) : 1
				presets := Rev_GetPresetsList()
				if (presets.Length > 1) {
					curIdx := 1
					for i, pn in presets
						if (pn = Rev_ActivePreset)
							curIdx := i
					nextIdx := Mod(curIdx - 1 + dir + presets.Length, presets.Length) + 1
					nextName := presets[nextIdx]
					try FileCopy(A_WorkingDir "\settings\nm_config.ini", pDir "\" Rev_ActivePreset ".ini", 1)
					try FileCopy(pDir "\" nextName ".ini", A_WorkingDir "\settings\nm_config.ini", 1)
					Rev_ActivePreset := nextName
					IniWrite(nextName, A_WorkingDir "\settings\modern_ui.ini", "UI", "ActivePreset")
					Reload
				}
			} else if (act = "delete" && pName != "" && pName != "Default") {
				try FileDelete(pDir "\" pName ".ini")
				if (Rev_ActivePreset = pName) {
					Rev_ActivePreset := "Default"
					IniWrite("Default", A_WorkingDir "\settings\modern_ui.ini", "UI", "ActivePreset")
				}
				Rev_SendFullState()
			}

		case "setUI":
			ini := A_WorkingDir "\settings\modern_ui.ini"
			if data.Has("theme")
				try IniWrite(data["theme"], ini, "UI", "Theme")
			if data.Has("accent")
				try IniWrite(data["accent"], ini, "UI", "Accent")

		case "action":
			act := data["name"]
			switch act {
				case "start":
					if (MainGui["StartButton"].Enabled = 1) {
						RemoteStart := 0
						SetTimer(start, -50)
					}
				case "pause":
					nm_Pause()
				case "stop":
					stop()
				case "exit":
					Rev_Closing := 1
					ExitApp()
				case "resetTotalStats":
					nm_ResetTotalStats()
					Rev_SendFullState()
				case "resetAllSettings":
					try FileDelete(A_WorkingDir "\settings\nm_config.ini")
					try FileDelete(A_WorkingDir "\settings\manual_planters.ini")
					stop()
				case "resetHotkeys":
					try {
						Hotkey StartHotkey, start, "Off"
						Hotkey PauseHotkey, nm_pause, "Off"
						Hotkey StopHotkey, stop, "Off"
						Hotkey AutoClickerHotkey, autoclicker, "Off"
						Hotkey TimersHotkey, timers, "Off"
						Hotkey DebugHotkey, nm_copyDebugLog, "Off"
					}
					IniWrite (StartHotkey := "F1"), "settings\nm_config.ini", "Settings", "StartHotkey"
					IniWrite (PauseHotkey := "F2"), "settings\nm_config.ini", "Settings", "PauseHotkey"
					IniWrite (StopHotkey := "F3"), "settings\nm_config.ini", "Settings", "StopHotkey"
					IniWrite (AutoClickerHotkey := "F4"), "settings\nm_config.ini", "Settings", "AutoClickerHotkey"
					IniWrite (TimersHotkey := "F5"), "settings\nm_config.ini", "Settings", "TimersHotkey"
					IniWrite (DebugHotkey := "F6"), "settings\nm_config.ini", "Settings", "DebugHotkey"
					try {
						Hotkey StartHotkey, start, "On"
						Hotkey PauseHotkey, nm_pause, "On"
						Hotkey StopHotkey, stop, "On"
						Hotkey AutoClickerHotkey, autoclicker, "On T2"
						Hotkey TimersHotkey, timers, "On"
						Hotkey DebugHotkey, nm_copyDebugLog, "On"
					}
					Rev_SendFullState()
				case "refreshRoblox":
					nm_UpdateDetectedApplication()
					Rev_SendFullState()
				case "testReconnect":
					SetTimer(nm_testReconnect, -50)
				case "openAutoJelly":
					SetTimer(blc_mutations, -50)
				case "openBasicEgg":
					SetTimer(nm_BasicEggHatcher, -50)
				case "openBitterberry":
					SetTimer(nm_BitterberryFeeder, -50)
				case "openExportHive":
					SetTimer(nm_GenerateBeeList, -50)
				case "openCalculators":
					SetTimer(nm_BSSCalculators, -50)
				case "calcTicketShop":
					nm_TicketShopCalculatorButton()
				case "calcSSA":
					nm_SSACalculatorButton()
				case "calcBond":
					nm_BondCalculatorButton()
				case "calcBeequip":
					nm_BeequipChancesButton()
				case "openFpsEditor":
					SetTimer(robloxFPSGui, -50)
				case "openAutoStart":
					SetTimer(nm_AutoStartManager, -50)
				case "toggleAutoClicker":
					SetTimer(autoclicker, -50)
				case "copyDebugLog":
					SetTimer(nm_copyDebugLog, -50)
				case "openTimers":
					ba_showPlanterTimers()
				case "openGitHub":
					Run "https://github.com/NatroTeam/NatroMacro"
				case "openDiscord":
					Run "https://discord.gg/natromacro"
				case "openRevWebsite":
					Run "https://revolutionmacro.com"
				case "openRevGitHub":
					Run "https://github.com/nosyliam/revolution-macro"
				case "openRevDiscord":
					Run "https://discord.gg/revolutionmacro"
				case "openBugs":
					nm_ReportBugButton()
				case "openSuggestions":
					nm_MakeSuggestionButton()
			}
	}
}
