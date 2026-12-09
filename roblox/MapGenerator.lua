--[[
	StarterMine - Map Generator
	========================================
	Карта со спавном и 10 тематическими локациями.
	
	Как использовать:
	1. Открой Roblox Studio и создай новый Baseplate (или пустой проект).
	2. В Explorer: ServerScriptService -> Insert Object -> Script.
	3. Скопируй содержимое этого файла в Script и запусти Play (или вставь в Command Bar).
	4. Скрипт создаст папку "StarterMineMap" в Workspace со всей картой.
	
	Можно запускать из Command Bar целиком (Ctrl+Shift+X / View -> Command Bar).
]]

local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")

math.randomseed(1337)

-- Очистка предыдущей версии (если есть)
local existing = Workspace:FindFirstChild("StarterMineMap")
if existing then existing:Destroy() end

local Map = Instance.new("Folder")
Map.Name = "StarterMineMap"
Map.Parent = Workspace

---------------------------------------------------------------------
-- УТИЛИТЫ
---------------------------------------------------------------------
local function folder(name, parent)
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent or Map
	return f
end

local function model(name, parent)
	local m = Instance.new("Model")
	m.Name = name
	m.Parent = parent or Map
	return m
end

local function part(props)
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.CanCollide = props.CanCollide ~= false
	p.Size = props.Size or Vector3.new(4, 1, 4)
	p.Position = props.Position or Vector3.new(0, 0, 0)
	if props.CFrame then p.CFrame = props.CFrame end
	p.Color = props.Color or Color3.fromRGB(163, 162, 165)
	p.Material = props.Material or Enum.Material.SmoothPlastic
	p.Transparency = props.Transparency or 0
	p.Reflectance = props.Reflectance or 0
	p.Name = props.Name or "Part"
	p.Shape = props.Shape or Enum.PartType.Block
	p.Parent = props.Parent or Map
	if props.Light then
		local light = Instance.new("PointLight")
		light.Brightness = props.Light.Brightness or 1
		light.Range = props.Light.Range or 16
		light.Color = props.Light.Color or p.Color
		light.Shadows = false
		light.Parent = p
	end
	return p
end

local function block(cf, size, color, material, parent, name)
	return part({
		CFrame = cf,
		Size = size,
		Color = color,
		Material = material or Enum.Material.SmoothPlastic,
		Parent = parent,
		Name = name or "Block",
	})
end

local function ball(pos, diameter, color, material, parent, name, transparency)
	return part({
		Position = pos,
		Size = Vector3.new(diameter, diameter, diameter),
		Color = color,
		Material = material or Enum.Material.SmoothPlastic,
		Shape = Enum.PartType.Ball,
		Parent = parent,
		Name = name or "Ball",
		Transparency = transparency or 0,
	})
end

local function cylinder(cf, size, color, material, parent, name)
	local p = block(cf, size, color, material, parent, name)
	p.Shape = Enum.PartType.Cylinder
	return p
end

local function disc(pos, diameter, thickness, color, material, parent, name, transparency)
	local p = part({
		Position = pos,
		Size = Vector3.new(thickness, diameter, diameter),
		Color = color,
		Material = material or Enum.Material.SmoothPlastic,
		Shape = Enum.PartType.Cylinder,
		Parent = parent,
		Name = name or "Disc",
		Transparency = transparency or 0,
	})
	-- Cylinder's long axis is X by default; rotate to stand upright (Y)
	p.CFrame = CFrame.new(pos) * CFrame.Angles(0, 0, math.rad(90))
	return p
end

local function makeWedge(cf, size, color, material, parent, name)
	local w = Instance.new("WedgePart")
	w.Anchored = true
	w.TopSurface = Enum.SurfaceType.Smooth
	w.BottomSurface = Enum.SurfaceType.Smooth
	w.Size = size
	w.CFrame = cf
	w.Color = color
	w.Material = material or Enum.Material.SmoothPlastic
	w.Name = name or "Wedge"
	w.Parent = parent or Map
	return w
end

local function billboard(parent, text, textColor, size)
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.new(0, 260, 0, 80)
	gui.StudsOffset = Vector3.new(0, 4, 0)
	gui.AlwaysOnTop = false
	gui.LightInfluence = 0
	gui.Parent = parent

	local label = Instance.new("TextLabel")
	label.Size = UDim2.new(1, 0, 1, 0)
	label.BackgroundTransparency = 0.25
	label.BackgroundColor3 = Color3.fromRGB(20, 20, 20)
	label.TextColor3 = textColor or Color3.fromRGB(255, 255, 255)
	label.TextScaled = true
	label.Font = Enum.Font.GothamBold
	label.Text = text
	label.Parent = gui

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = label

	local padding = Instance.new("UIPadding")
	padding.PaddingLeft = UDim.new(0, 10)
	padding.PaddingRight = UDim.new(0, 10)
	padding.PaddingTop = UDim.new(0, 6)
	padding.PaddingBottom = UDim.new(0, 6)
	padding.Parent = label

	return gui
end

local function makeSign(parent, position, text, textColor)
	-- position = точка на земле (основание таблички)
	local post = block(
		CFrame.new(position + Vector3.new(0, 3, 0)),
		Vector3.new(0.6, 6, 0.6),
		Color3.fromRGB(90, 60, 40),
		Enum.Material.Wood,
		parent,
		"SignPost"
	)
	local board = block(
		CFrame.new(position + Vector3.new(0, 6.6, 0)),
		Vector3.new(6, 2.4, 0.4),
		Color3.fromRGB(120, 80, 50),
		Enum.Material.Wood,
		parent,
		"SignBoard"
	)
	billboard(board, text, textColor)
	return post
end

local function addLight(parent, position, color, brightness, range)
	local att = Instance.new("Attachment")
	att.Position = Vector3.new(0, 0, 0)
	local p = part({
		Position = position,
		Size = Vector3.new(0.5, 0.5, 0.5),
		Color = color,
		Material = Enum.Material.Neon,
		Transparency = 1,
		CanCollide = false,
		Parent = parent,
		Name = "LightSource",
	})
	local light = Instance.new("PointLight")
	light.Color = color
	light.Brightness = brightness or 1.5
	light.Range = range or 30
	light.Shadows = false
	light.Parent = p
	return p
end

---------------------------------------------------------------------
-- ДЕКОРАЦИИ (общие)
---------------------------------------------------------------------
local function makeTree(parent, pos, trunkColor, leafColor, scale)
	scale = scale or 1
	local t = model("Tree", parent)
	local trunkH = 6 * scale
	local trunkW = 1.2 * scale
	block(
		CFrame.new(pos + Vector3.new(0, trunkH / 2, 0)),
		Vector3.new(trunkW, trunkH, trunkW),
		trunkColor or Color3.fromRGB(101, 67, 33),
		Enum.Material.Wood,
		t,
		"Trunk"
	)
	local leafY = pos.Y + trunkH
	local leafSizes = {4.5 * scale, 3.8 * scale, 3.0 * scale}
	for i, s in ipairs(leafSizes) do
		ball(
			Vector3.new(pos.X, leafY + (i - 1) * 1.8 * scale, pos.Z),
			s,
			leafColor or Color3.fromRGB(52, 142, 64),
			Enum.Material.Grass,
			t,
			"Leaves" .. i
		)
	end
	return t
end

local function makePine(parent, pos, scale)
	scale = scale or 1
	local t = model("Pine", parent)
	local trunkH = 5 * scale
	block(
		CFrame.new(pos + Vector3.new(0, trunkH / 2, 0)),
		Vector3.new(1.2 * scale, trunkH, 1.2 * scale),
		Color3.fromRGB(92, 60, 35),
		Enum.Material.Wood,
		t,
		"Trunk"
	)
	local baseY = pos.Y + trunkH
	local tiers = {
		{size = Vector3.new(5 * scale, 3.5 * scale, 5 * scale), y = 0},
		{size = Vector3.new(4 * scale, 3 * scale, 4 * scale), y = 2.2 * scale},
		{size = Vector3.new(3 * scale, 2.5 * scale, 3 * scale), y = 4.2 * scale},
	}
	for i, tier in ipairs(tiers) do
		-- use a wedge pyramid approximation with 4 wedges? simpler: use stacked balls flattened + a cone look via wedges
		-- Simpler: use a tilted block stack approximated by a ball squashed vertically via mesh-like look not possible
		-- Use blocks rotated 45 degrees stacked to suggest a pine
		local s = tier.size
		local y = baseY + tier.y
		block(
			CFrame.new(pos.X, y, pos.Z),
			Vector3.new(s.X, s.Y, s.Z),
			Color3.fromRGB(34, 85, 45),
			Enum.Material.Grass,
			t,
			"Tier" .. i
		)
		block(
			CFrame.new(pos.X, y, pos.Z) * CFrame.Angles(0, math.rad(45), 0),
			Vector3.new(s.X * 0.85, s.Y * 0.9, s.Z * 0.85),
			Color3.fromRGB(40, 100, 52),
			Enum.Material.Grass,
			t,
			"Tier" .. i .. "b"
		)
	end
	return t
end

local function makePalm(parent, pos, scale)
	scale = scale or 1
	local t = model("Palm", parent)
	local trunkH = 8 * scale
	local segments = 5
	for i = 1, segments do
		local y = pos.Y + (i - 0.5) * (trunkH / segments)
		local lean = (i - 1) * 0.35 * scale
		block(
			CFrame.new(pos.X + lean, y, pos.Z) * CFrame.Angles(0, 0, math.rad(-6 * (i - 1))),
			Vector3.new(1 * scale, trunkH / segments + 0.2, 1 * scale),
			Color3.fromRGB(140, 100, 60),
			Enum.Material.Wood,
			t,
			"Trunk" .. i
		)
	end
	local top = Vector3.new(pos.X + (segments - 1) * 0.35 * scale + 0.6 * scale, pos.Y + trunkH, pos.Z)
	for i = 1, 6 do
		local angle = (i / 6) * math.pi * 2
		local len = 4.5 * scale
		local cx = top.X + math.cos(angle) * len / 2
		local cz = top.Z + math.sin(angle) * len / 2
		local cy = top.Y - 0.4 * scale
		local cf = CFrame.new(cx, cy, cz) * CFrame.Angles(math.rad(20), -angle + math.rad(90), 0)
		block(cf, Vector3.new(len, 0.3 * scale, 1.2 * scale), Color3.fromRGB(60, 150, 60), Enum.Material.Grass, t, "Leaf" .. i)
	end
	ball(top + Vector3.new(0, -0.3, 0), 1.2 * scale, Color3.fromRGB(120, 85, 40), Enum.Material.Wood, t, "Crown")
	return t
end

local function makeRock(parent, pos, size, color)
	local r = block(
		CFrame.new(pos) * CFrame.Angles(math.rad(math.random(-15, 15)), math.rad(math.random(0, 180)), math.rad(math.random(-15, 15))),
		size,
		color or Color3.fromRGB(120, 120, 120),
		Enum.Material.Slate,
		parent,
		"Rock"
	)
	return r
end

local function makeCrystal(parent, pos, height, color, material)
	local m = model("Crystal", parent)
	local baseW = height * 0.35
	-- main spike
	local p = block(
		CFrame.new(pos + Vector3.new(0, height / 2, 0)) * CFrame.Angles(0, math.rad(math.random(0, 90)), 0),
		Vector3.new(baseW, height, baseW),
		color,
		material or Enum.Material.Neon,
		m,
		"CrystalMain"
	)
	p.Reflectance = 0.1
	-- smaller side crystals
	for i = 1, 2 do
		local h2 = height * (0.4 + math.random() * 0.25)
		local ang = math.random(0, 360)
		local ox = math.cos(math.rad(ang)) * baseW * 0.6
		local oz = math.sin(math.rad(ang)) * baseW * 0.6
		local tilt = math.random(15, 30)
		local c2 = block(
			CFrame.new(pos + Vector3.new(ox, h2 / 2, oz)) * CFrame.Angles(math.rad(tilt), math.rad(ang), 0),
			Vector3.new(baseW * 0.6, h2, baseW * 0.6),
			color,
			material or Enum.Material.Neon,
			m,
			"CrystalSide" .. i
		)
		c2.Reflectance = 0.1
	end
	return m
end

local function makeFlower(parent, pos, petalColor)
	local m = model("Flower", parent)
	local stem = block(CFrame.new(pos + Vector3.new(0, 0.6, 0)), Vector3.new(0.15, 1.2, 0.15), Color3.fromRGB(60, 120, 50), Enum.Material.Grass, m, "Stem")
	stem.CanCollide = false
	for i = 1, 5 do
		local a = (i / 5) * math.pi * 2
		local px = pos.X + math.cos(a) * 0.25
		local pz = pos.Z + math.sin(a) * 0.25
		local petal = ball(Vector3.new(px, pos.Y + 1.3, pz), 0.35, petalColor, Enum.Material.SmoothPlastic, m, "Petal" .. i)
		petal.CanCollide = false
	end
	local c = ball(Vector3.new(pos.X, pos.Y + 1.3, pos.Z), 0.25, Color3.fromRGB(255, 230, 80), Enum.Material.SmoothPlastic, m, "Center")
	c.CanCollide = false
	return m
end

local function makeBush(parent, pos, color, scale)
	scale = scale or 1
	local m = model("Bush", parent)
	local c = color or Color3.fromRGB(45, 120, 55)
	local b1 = ball(pos + Vector3.new(0, 1 * scale, 0), 2.4 * scale, c, Enum.Material.Grass, m, "Bush1")
	local b2 = ball(pos + Vector3.new(0.8 * scale, 0.8 * scale, 0.3 * scale), 1.8 * scale, c, Enum.Material.Grass, m, "Bush2")
	local b3 = ball(pos + Vector3.new(-0.7 * scale, 0.7 * scale, -0.4 * scale), 1.6 * scale, c, Enum.Material.Grass, m, "Bush3")
	b1.CanCollide = false
	b2.CanCollide = false
	b3.CanCollide = false
	return m
end

local function makeLantern(parent, pos, lightColor)
	local m = model("Lantern", parent)
	block(CFrame.new(pos + Vector3.new(0, 1.5, 0)), Vector3.new(0.4, 3, 0.4), Color3.fromRGB(60, 60, 60), Enum.Material.Metal, m, "Pole")
	local lamp = block(CFrame.new(pos + Vector3.new(0, 3.3, 0)), Vector3.new(1.2, 1.4, 1.2), lightColor or Color3.fromRGB(255, 220, 150), Enum.Material.Neon, m, "Lamp")
	local light = Instance.new("PointLight")
	light.Color = lightColor or Color3.fromRGB(255, 220, 150)
	light.Brightness = 1.2
	light.Range = 22
	light.Shadows = false
	light.Parent = lamp
	block(CFrame.new(pos + Vector3.new(0, 4.2, 0)), Vector3.new(1.5, 0.4, 1.5), Color3.fromRGB(50, 50, 55), Enum.Material.Metal, m, "Cap")
	return m
end

local function scatter(func, count, center, radius, minDist)
	-- helper: scatter decorations in a circle area
	minDist = minDist or 4
	local placed = {}
	for _ = 1, count do
		for _attempt = 1, 12 do
			local angle = math.random() * math.pi * 2
			local r = math.sqrt(math.random()) * radius
			local x = center.X + math.cos(angle) * r
			local z = center.Z + math.sin(angle) * r
			local ok = true
			for _, p in ipairs(placed) do
				local dx, dz = x - p.X, z - p.Z
				if (dx * dx + dz * dz) < (minDist * minDist) then ok = false break end
			end
			if ok then
				table.insert(placed, Vector3.new(x, center.Y, z))
				func(Vector3.new(x, center.Y, z))
				break
			end
		end
	end
end

---------------------------------------------------------------------
-- КОНФИГУРАЦИЯ КАРТЫ
---------------------------------------------------------------------
local BASE_Y = 5
local ZONE_HALF = 42          -- половина размера зоны (зона ~84x84)
local SPAWN_HALF = 38         -- половина спавна
local RING_RADIUS = 145       -- расстояние от центра до центра зоны
local PATH_WIDTH = 16

local ZONE_DEFS = {
	{ key = "Forest",      name = "Волшебный лес",       color = Color3.fromRGB(80, 200, 120) },
	{ key = "Sakura",      name = "Сакура-сад",          color = Color3.fromRGB(255, 170, 200) },
	{ key = "Desert",      name = "Пустынный оазис",     color = Color3.fromRGB(255, 210, 120) },
	{ key = "Snow",        name = "Снежные вершины",     color = Color3.fromRGB(180, 225, 255) },
	{ key = "Volcano",     name = "Вулканические земли", color = Color3.fromRGB(255, 120, 70) },
	{ key = "Crystal",     name = "Хрустальная пещера",  color = Color3.fromRGB(180, 140, 255) },
	{ key = "Beach",       name = "Тропический пляж",    color = Color3.fromRGB(255, 235, 140) },
	{ key = "Medieval",    name = "Средневековая деревня", color = Color3.fromRGB(210, 180, 130) },
	{ key = "Floating",    name = "Парящие острова",     color = Color3.fromRGB(140, 220, 255) },
	{ key = "NeonCity",    name = "Неоновый город",      color = Color3.fromRGB(255, 0, 170) },
}

local function zoneCenter(index)
	-- index 1..10, arranged in a circle; start at -90 degrees (top/north)
	local angle = math.rad(-90 + (index - 1) * 36)
	return Vector3.new(math.cos(angle) * RING_RADIUS, BASE_Y, math.sin(angle) * RING_RADIUS)
end

-- Направление от центра зоны к спавну (для размещения входа/таблички лицом к центру карты)
local function towardSpawn(center)
	local flat = Vector3.new(center.X, 0, center.Z)
	if flat.Magnitude < 0.001 then return Vector3.new(0, 0, -1) end
	return -flat.Unit
end

local function frontPos(center, dist, yOffset)
	local dir = towardSpawn(center)
	return center + dir * dist + Vector3.new(0, yOffset or 0, 0)
end

---------------------------------------------------------------------
-- ОСВЕЩЕНИЕ / АТМОСФЕРА
---------------------------------------------------------------------
Lighting.Ambient = Color3.fromRGB(120, 120, 130)
Lighting.OutdoorAmbient = Color3.fromRGB(140, 140, 150)
Lighting.Brightness = 2
Lighting.ClockTime = 14
Lighting.GeographicLatitude = 35

local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere")
atmosphere.Density = 0.25
atmosphere.Offset = 0.1
atmosphere.Color = Color3.fromRGB(199, 210, 225)
atmosphere.Decay = Color3.fromRGB(120, 140, 170)
atmosphere.Glare = 0
atmosphere.Haze = 1.5
atmosphere.Parent = Lighting

---------------------------------------------------------------------
-- СПАВН
---------------------------------------------------------------------
local spawnFolder = folder("Spawn", Map)

local function buildSpawn()
	-- Основная платформа
	local base = block(
		CFrame.new(0, BASE_Y - 1, 0),
		Vector3.new(SPAWN_HALF * 2, 2, SPAWN_HALF * 2),
		Color3.fromRGB(110, 110, 115),
		Enum.Material.Slate,
		spawnFolder,
		"SpawnBase"
	)

	-- Декоративная окантовка
	local borderColor = Color3.fromRGB(70, 70, 75)
	local t = 2
	local h = 2.2
	local s = SPAWN_HALF * 2
	local offsets = {
		{pos = Vector3.new(0, BASE_Y - 0.9, -SPAWN_HALF + t/2), size = Vector3.new(s, h, t)},
		{pos = Vector3.new(0, BASE_Y - 0.9, SPAWN_HALF - t/2),  size = Vector3.new(s, h, t)},
		{pos = Vector3.new(-SPAWN_HALF + t/2, BASE_Y - 0.9, 0), size = Vector3.new(t, h, s - t*2)},
		{pos = Vector3.new(SPAWN_HALF - t/2, BASE_Y - 0.9, 0),  size = Vector3.new(t, h, s - t*2)},
	}
	for _, o in ipairs(offsets) do
		block(CFrame.new(o.pos), o.size, borderColor, Enum.Material.Slate, spawnFolder, "Border")
	end

	-- Центральный декоративный круг
	disc(Vector3.new(0, BASE_Y + 0.05, 0), 28, 0.2, Color3.fromRGB(145, 145, 150), Enum.Material.Marble, spawnFolder, "CenterDisc")
	disc(Vector3.new(0, BASE_Y + 0.1, 0), 18, 0.2, Color3.fromRGB(170, 170, 175), Enum.Material.Marble, spawnFolder, "CenterDisc2")
	disc(Vector3.new(0, BASE_Y + 0.15, 0), 8, 0.2, Color3.fromRGB(200, 200, 205), Enum.Material.Marble, spawnFolder, "CenterDisc3")

	-- Центральный монумент / фонтан
	local monument = model("Monument", spawnFolder)
	disc(Vector3.new(0, BASE_Y + 0.6, 0), 10, 1.2, Color3.fromRGB(130, 130, 140), Enum.Material.Concrete, monument, "FountainBase")
	disc(Vector3.new(0, BASE_Y + 1.4, 0), 7, 0.8, Color3.fromRGB(160, 160, 170), Enum.Material.Concrete, monument, "FountainMid")
	-- вода
	local water = disc(Vector3.new(0, BASE_Y + 1.5, 0), 6, 0.6, Color3.fromRGB(80, 180, 255), Enum.Material.Glass, monument, "FountainWater", 0.3)
	water.CanCollide = false
	-- колонна
	block(CFrame.new(0, BASE_Y + 4, 0), Vector3.new(2, 5, 2), Color3.fromRGB(190, 190, 195), Enum.Material.Marble, monument, "Pillar")
	ball(Vector3.new(0, BASE_Y + 7.2, 0), 2.8, Color3.fromRGB(120, 200, 255), Enum.Material.Neon, monument, "Orb", 0.2)
	addLight(monument, Vector3.new(0, BASE_Y + 7.2, 0), Color3.fromRGB(140, 210, 255), 2, 40)

	-- 4 фонаря по углам центральной площади
	local lampOffset = 12
	for _, dx in ipairs({-lampOffset, lampOffset}) do
		for _, dz in ipairs({-lampOffset, lampOffset}) do
			makeLantern(monument, Vector3.new(dx, BASE_Y, dz), Color3.fromRGB(255, 230, 170))
		end
	end

	-- Скамейки (простые)
	local function bench(pos, rot)
		local b = model("Bench", spawnFolder)
		local cf = CFrame.new(pos) * CFrame.Angles(0, rot, 0)
		block(cf * CFrame.new(0, 1, 0), Vector3.new(4, 0.4, 1.6), Color3.fromRGB(130, 85, 50), Enum.Material.Wood, b, "Seat")
		block(cf * CFrame.new(0, 1.8, -0.7), Vector3.new(4, 1.6, 0.3), Color3.fromRGB(130, 85, 50), Enum.Material.Wood, b, "Back")
		block(cf * CFrame.new(-1.5, 0.5, 0), Vector3.new(0.3, 1, 1.2), Color3.fromRGB(60, 60, 65), Enum.Material.Metal, b, "Leg1")
		block(cf * CFrame.new(1.5, 0.5, 0), Vector3.new(0.3, 1, 1.2), Color3.fromRGB(60, 60, 65), Enum.Material.Metal, b, "Leg2")
	end
	bench(Vector3.new(-18, BASE_Y, 0), math.rad(90))
	bench(Vector3.new(18, BASE_Y, 0), math.rad(-90))
	bench(Vector3.new(0, BASE_Y, -18), 0)
	bench(Vector3.new(0, BASE_Y, 18), math.rad(180))

	-- Деревья/зелень по краям спавна
	local spawnTrees = {
		Vector3.new(-28, BASE_Y, -28), Vector3.new(28, BASE_Y, -28),
		Vector3.new(-28, BASE_Y, 28),  Vector3.new(28, BASE_Y, 28),
		Vector3.new(-30, BASE_Y, 0),   Vector3.new(30, BASE_Y, 0),
		Vector3.new(0, BASE_Y, -30),   Vector3.new(0, BASE_Y, 30),
	}
	for i, p in ipairs(spawnTrees) do
		makeTree(spawnFolder, p, Color3.fromRGB(100, 65, 35), Color3.fromRGB(55 + i * 3, 145, 65), 1)
	end
	for _, p in ipairs({
		Vector3.new(-20, BASE_Y, -32), Vector3.new(20, BASE_Y, -32),
		Vector3.new(-20, BASE_Y, 32),  Vector3.new(20, BASE_Y, 32),
	}) do
		makeBush(spawnFolder, p, Color3.fromRGB(50, 130, 60), 1)
	end

	-- SpawnLocation
	local spawnLoc = Instance.new("SpawnLocation")
	spawnLoc.Name = "SpawnLocation"
	spawnLoc.Size = Vector3.new(10, 1, 10)
	spawnLoc.Position = Vector3.new(0, BASE_Y + 0.5, 0)
	spawnLoc.Anchored = true
	spawnLoc.Color = Color3.fromRGB(120, 200, 255)
	spawnLoc.Material = Enum.Material.Marble
	spawnLoc.TopSurface = Enum.SurfaceType.Smooth
	spawnLoc.BottomSurface = Enum.SurfaceType.Smooth
	spawnLoc.Parent = spawnFolder

	-- Табличка "СПАВН"
	makeSign(spawnFolder, Vector3.new(0, BASE_Y, 10), "СПАВН / SPAWN", Color3.fromRGB(255, 255, 255))

	-- Направляющие указатели к локациям
	for i, def in ipairs(ZONE_DEFS) do
		local angle = math.rad(-90 + (i - 1) * 36)
		local dir = Vector3.new(math.cos(angle), 0, math.sin(angle))
		local pos = dir * (SPAWN_HALF - 6) + Vector3.new(0, BASE_Y, 0)
		local signPos = pos
		makeSign(spawnFolder, signPos, i .. ". " .. def.name, def.color)
	end
end

---------------------------------------------------------------------
-- ПУТИ И ПЛАТФОРМЫ ЗОН
---------------------------------------------------------------------
local function buildPath(index, center)
	local angle = math.rad(-90 + (index - 1) * 36)
	local dir = Vector3.new(math.cos(angle), 0, math.sin(angle))
	local startPos = dir * (SPAWN_HALF - 2)
	local endPos = dir * (RING_RADIUS - ZONE_HALF + 2)
	local mid = (startPos + endPos) / 2
	local length = (endPos - startPos).Magnitude

	local path = block(
		CFrame.new(mid.X, BASE_Y - 0.9, mid.Z) * CFrame.Angles(0, -angle, 0),
		Vector3.new(length, 1.6, PATH_WIDTH),
		Color3.fromRGB(135, 135, 140),
		Enum.Material.Slate,
		spawnFolder,
		"Path_" .. index
	)

	-- бортики пути
	local edgeColor = Color3.fromRGB(95, 95, 100)
	for side = -1, 1, 2 do
		local perp = Vector3.new(-dir.Z, 0, dir.X) * side * (PATH_WIDTH / 2 - 0.6)
		block(
			CFrame.new(mid.X + perp.X, BASE_Y - 0.5, mid.Z + perp.Z) * CFrame.Angles(0, -angle, 0),
			Vector3.new(length, 1.0, 1.2),
			edgeColor,
			Enum.Material.Slate,
			spawnFolder,
			"PathEdge_" .. index .. "_" .. side
		)
	end

	-- фонарики вдоль пути
	local steps = 3
	for s = 1, steps do
		local t = s / (steps + 1)
		local p = startPos:Lerp(endPos, t)
		local perp = Vector3.new(-dir.Z, 0, dir.X) * (PATH_WIDTH / 2 + 1.2)
		makeLantern(spawnFolder, Vector3.new(p.X + perp.X, BASE_Y, p.Z + perp.Z), Color3.fromRGB(255, 225, 160))
	end

	return path
end

local function buildZonePlatform(center, color, material, parent, name)
	local p = block(
		CFrame.new(center.X, BASE_Y - 1, center.Z),
		Vector3.new(ZONE_HALF * 2, 2, ZONE_HALF * 2),
		color,
		material or Enum.Material.Grass,
		parent,
		name or "Platform"
	)
	-- небольшая окантовка
	local borderH = 0.6
	local borderY = BASE_Y + 0.1
	local s = ZONE_HALF * 2
	local b = 1.2
	local borderColor = Color3.fromRGB(
		math.clamp(math.floor(color.R * 255 * 0.7), 0, 255),
		math.clamp(math.floor(color.G * 255 * 0.7), 0, 255),
		math.clamp(math.floor(color.B * 255 * 0.7), 0, 255)
	)
	local edges = {
		{Vector3.new(center.X, borderY, center.Z - ZONE_HALF + b/2), Vector3.new(s, borderH, b)},
		{Vector3.new(center.X, borderY, center.Z + ZONE_HALF - b/2), Vector3.new(s, borderH, b)},
		{Vector3.new(center.X - ZONE_HALF + b/2, borderY, center.Z), Vector3.new(b, borderH, s - b*2)},
		{Vector3.new(center.X + ZONE_HALF - b/2, borderY, center.Z), Vector3.new(b, borderH, s - b*2)},
	}
	for _, e in ipairs(edges) do
		block(CFrame.new(e[1]), e[2], borderColor, material or Enum.Material.Grass, parent, "Edge")
	end
	return p
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 1: ВОЛШЕБНЫЙ ЛЕС
---------------------------------------------------------------------
local function buildForest(center)
	local f = folder("Zone_01_Forest", Map)
	buildZonePlatform(center, Color3.fromRGB(65, 135, 60), Enum.Material.Grass, f, "ForestFloor")

	-- табличка
	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "1. Волшебный лес", Color3.fromRGB(150, 255, 150))

	-- деревья
	local treePositions = {
		Vector3.new(-28, 0, -20), Vector3.new(-20, 0, 10), Vector3.new(-10, 0, -28),
		Vector3.new(10, 0, -22),  Vector3.new(26, 0, -12), Vector3.new(28, 0, 18),
		Vector3.new(15, 0, 26),   Vector3.new(-15, 0, 26), Vector3.new(-28, 0, 20),
		Vector3.new(0, 0, 5),     Vector3.new(18, 0, 0),   Vector3.new(-22, 0, -5),
	}
	for i, off in ipairs(treePositions) do
		local scale = 0.85 + (i % 4) * 0.12
		local leaf = Color3.fromRGB(40 + (i % 3) * 15, 130 + (i % 4) * 10, 50 + (i % 2) * 10)
		makeTree(f, center + off + Vector3.new(0, BASE_Y, 0), Color3.fromRGB(100, 65, 35), leaf, scale)
	end

	-- кусты
	for i = 1, 8 do
		local angle = (i / 8) * math.pi * 2
		local r = 18 + (i % 3) * 5
		makeBush(f, center + Vector3.new(math.cos(angle) * r, BASE_Y, math.sin(angle) * r), Color3.fromRGB(40 + i * 3, 115, 50), 0.9 + (i % 3) * 0.2)
	end

	-- светящиеся грибы
	local mushroomColors = {
		Color3.fromRGB(255, 120, 180),
		Color3.fromRGB(120, 200, 255),
		Color3.fromRGB(180, 255, 120),
	}
	for i = 1, 9 do
		local angle = math.random() * math.pi * 2
		local r = 6 + math.random() * 28
		local pos = center + Vector3.new(math.cos(angle) * r, BASE_Y, math.sin(angle) * r)
		local col = mushroomColors[(i % #mushroomColors) + 1]
		local m = model("Mushroom", f)
		block(CFrame.new(pos + Vector3.new(0, 0.8, 0)), Vector3.new(0.6, 1.6, 0.6), Color3.fromRGB(240, 235, 220), Enum.Material.SmoothPlastic, m, "Stem")
		local cap = block(CFrame.new(pos + Vector3.new(0, 1.8, 0)), Vector3.new(1.8, 0.7, 1.8), col, Enum.Material.Neon, m, "Cap")
		local light = Instance.new("PointLight")
		light.Color = col
		light.Brightness = 0.8
		light.Range = 10
		light.Shadows = false
		light.Parent = cap
	end

	-- цветы
	local flowerColors = {Color3.fromRGB(255, 100, 140), Color3.fromRGB(255, 220, 90), Color3.fromRGB(170, 130, 255), Color3.fromRGB(255, 160, 200)}
	for i = 1, 18 do
		local angle = math.random() * math.pi * 2
		local r = 4 + math.random() * 30
		local pos = center + Vector3.new(math.cos(angle) * r, BASE_Y, math.sin(angle) * r)
		makeFlower(f, pos, flowerColors[(i % #flowerColors) + 1])
	end

	-- маленький пруд
	local pondPos = center + Vector3.new(-12, BASE_Y + 0.05, 10)
	disc(pondPos, 12, 0.3, Color3.fromRGB(70, 150, 210), Enum.Material.Glass, f, "Pond", 0.25)
	disc(pondPos + Vector3.new(0, -0.1, 0), 13, 0.3, Color3.fromRGB(90, 80, 70), Enum.Material.Rock, f, "PondRim")
	-- кувшинки
	for i = 1, 3 do
		local a = (i / 3) * math.pi * 2
		ball(pondPos + Vector3.new(math.cos(a) * 3, 0.2, math.sin(a) * 3), 1.2, Color3.fromRGB(70, 160, 80), Enum.Material.Grass, f, "LilyPad")
	end

	-- "светлячки" (маленькие неоновые огоньки)
	for i = 1, 10 do
		local angle = math.random() * math.pi * 2
		local r = math.random() * 28
		local y = BASE_Y + 2 + math.random() * 5
		local p = part({
			Position = center + Vector3.new(math.cos(angle) * r, y, math.sin(angle) * r),
			Size = Vector3.new(0.4, 0.4, 0.4),
			Color = Color3.fromRGB(220, 255, 120),
			Material = Enum.Material.Neon,
			Shape = Enum.PartType.Ball,
			Parent = f,
			Name = "Firefly",
			CanCollide = false,
		})
		local l = Instance.new("PointLight")
		l.Color = Color3.fromRGB(220, 255, 120)
		l.Brightness = 0.6
		l.Range = 8
		l.Shadows = false
		l.Parent = p
	end

	-- каменная арка у входа (со стороны спавна)
	local dir = towardSpawn(center)
	local archCenter = center + dir * (ZONE_HALF - 4) + Vector3.new(0, BASE_Y, 0)
	local right = Vector3.new(-dir.Z, 0, dir.X)
	for side = -1, 1, 2 do
		local p = archCenter + right * (side * 3) + Vector3.new(0, 3, 0)
		block(CFrame.new(p, p + dir), Vector3.new(1.8, 6, 1.8), Color3.fromRGB(130, 130, 130), Enum.Material.Slate, f, "ArchPillar")
	end
	local topP = archCenter + Vector3.new(0, 6.3, 0)
	block(CFrame.new(topP, topP + dir), Vector3.new(8.5, 1.2, 2.2), Color3.fromRGB(130, 130, 130), Enum.Material.Slate, f, "ArchTop")
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 2: САКУРА-САД
---------------------------------------------------------------------
local function makeSakuraTree(parent, pos, scale)
	scale = scale or 1
	local t = model("SakuraTree", parent)
	local trunkH = 6.5 * scale
	-- ствол
	block(
		CFrame.new(pos + Vector3.new(0, trunkH / 2, 0)),
		Vector3.new(1.2 * scale, trunkH, 1.2 * scale),
		Color3.fromRGB(90, 55, 40),
		Enum.Material.Wood,
		t,
		"Trunk"
	)
	-- ветви
	for i = 1, 3 do
		local ang = (i / 3) * math.pi * 2
		local len = 3 * scale
		local bx = pos.X + math.cos(ang) * len * 0.4
		local bz = pos.Z + math.sin(ang) * len * 0.4
		local by = pos.Y + trunkH - 0.5 + i * 0.3
		block(
			CFrame.new(bx, by, bz) * CFrame.Angles(math.rad(25), ang, 0),
			Vector3.new(0.7 * scale, 0.7 * scale, len),
			Color3.fromRGB(90, 55, 40),
			Enum.Material.Wood,
			t,
			"Branch" .. i
		)
	end
	-- крона (розовые облака)
	local topY = pos.Y + trunkH
	local blobs = {
		{off = Vector3.new(0, 1.5 * scale, 0), s = 5.5 * scale},
		{off = Vector3.new(2 * scale, 0.8 * scale, 1 * scale), s = 4.2 * scale},
		{off = Vector3.new(-2.2 * scale, 0.6 * scale, -0.5 * scale), s = 4.0 * scale},
		{off = Vector3.new(0.5 * scale, 0.5 * scale, -2.2 * scale), s = 3.8 * scale},
		{off = Vector3.new(-0.5 * scale, 2.5 * scale, 0.5 * scale), s = 3.5 * scale},
	}
	for i, b in ipairs(blobs) do
		local pink = Color3.fromRGB(255, 170 + (i % 3) * 10, 200 + (i % 2) * 10)
		ball(pos + Vector3.new(0, topY - pos.Y, 0) + b.off, b.s, pink, Enum.Material.Grass, t, "Blossom" .. i)
	end
	return t
end

local function buildSakura(center)
	local f = folder("Zone_02_Sakura", Map)
	buildZonePlatform(center, Color3.fromRGB(85, 150, 75), Enum.Material.Grass, f, "SakuraFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "2. Сакура-сад", Color3.fromRGB(255, 190, 220))

	-- сакуры
	local spots = {
		Vector3.new(-26, 0, -18), Vector3.new(24, 0, -20), Vector3.new(-24, 0, 20),
		Vector3.new(26, 0, 18),   Vector3.new(-10, 0, -28), Vector3.new(12, 0, 28),
		Vector3.new(-30, 0, 0),   Vector3.new(30, 0, 2),
	}
	for i, off in ipairs(spots) do
		makeSakuraTree(f, center + off + Vector3.new(0, BASE_Y, 0), 0.9 + (i % 3) * 0.1)
	end

	-- каменная дорожка
	for i = -5, 5 do
		local z = i * 6
		local stone = block(
			CFrame.new(center + Vector3.new((i % 2) * 1.2, BASE_Y + 0.12, z)) * CFrame.Angles(0, math.rad(i * 7), 0),
			Vector3.new(3.5, 0.25, 3),
			Color3.fromRGB(175, 170, 160),
			Enum.Material.Slate,
			f,
			"PathStone"
		)
	end

	-- пруд
	local pondPos = center + Vector3.new(10, BASE_Y + 0.05, 0)
	disc(pondPos, 16, 0.3, Color3.fromRGB(90, 170, 210), Enum.Material.Glass, f, "Pond", 0.25)
	disc(pondPos + Vector3.new(0, -0.1, 0), 17.2, 0.3, Color3.fromRGB(120, 115, 105), Enum.Material.Rock, f, "PondRim")

	-- мостик через пруд
	local bridge = model("Bridge", f)
	for i = -2, 2 do
		block(
			CFrame.new(pondPos + Vector3.new(0, 0.8, i * 1.6)),
			Vector3.new(5, 0.3, 1.4),
			Color3.fromRGB(150, 90, 55),
			Enum.Material.Wood,
			bridge,
			"Plank" .. i
		)
	end
	for side = -1, 1, 2 do
		for i = -2, 2 do
			block(
				CFrame.new(pondPos + Vector3.new(side * 2.3, 1.6, i * 1.6)),
				Vector3.new(0.3, 1.6, 0.3),
				Color3.fromRGB(130, 75, 45),
				Enum.Material.Wood,
				bridge,
				"RailPost"
			)
		end
		block(
			CFrame.new(pondPos + Vector3.new(side * 2.3, 2.3, 0)),
			Vector3.new(0.25, 0.25, 7),
			Color3.fromRGB(130, 75, 45),
			Enum.Material.Wood,
			bridge,
			"Rail"
		)
	end

	-- каменные фонари
	for _, off in ipairs({Vector3.new(-12, 0, -12), Vector3.new(-12, 0, 12), Vector3.new(-28, 0, -6), Vector3.new(-28, 0, 8)}) do
		local lp = center + off + Vector3.new(0, BASE_Y, 0)
		local m = model("StoneLantern", f)
		block(CFrame.new(lp + Vector3.new(0, 0.8, 0)), Vector3.new(1.6, 1.6, 1.6), Color3.fromRGB(150, 145, 135), Enum.Material.Slate, m, "Base")
		block(CFrame.new(lp + Vector3.new(0, 2.0, 0)), Vector3.new(1.0, 1.2, 1.0), Color3.fromRGB(140, 135, 125), Enum.Material.Slate, m, "Stem")
		local lamp = block(CFrame.new(lp + Vector3.new(0, 3.0, 0)), Vector3.new(1.6, 1.2, 1.6), Color3.fromRGB(255, 210, 170), Enum.Material.Neon, m, "Light")
		local light = Instance.new("PointLight")
		light.Color = Color3.fromRGB(255, 200, 150)
		light.Brightness = 0.8
		light.Range = 18
		light.Shadows = false
		light.Parent = lamp
		block(CFrame.new(lp + Vector3.new(0, 3.9, 0)), Vector3.new(2.2, 0.8, 2.2), Color3.fromRGB(130, 125, 115), Enum.Material.Slate, m, "Roof")
	end

	-- лепестки на земле
	for i = 1, 30 do
		local angle = math.random() * math.pi * 2
		local r = math.random() * 34
		local p = center + Vector3.new(math.cos(angle) * r, BASE_Y + 0.12, math.sin(angle) * r)
		local petal = block(
			CFrame.new(p) * CFrame.Angles(0, math.rad(math.random(0, 180)), 0),
			Vector3.new(0.6, 0.05, 0.6),
			Color3.fromRGB(255, 180, 205),
			Enum.Material.SmoothPlastic,
			f,
			"Petal"
		)
		petal.CanCollide = false
	end

	-- кусты с розовыми цветами
	for i = 1, 6 do
		local angle = (i / 6) * math.pi * 2
		local r = 26
		local pos = center + Vector3.new(math.cos(angle) * r, BASE_Y, math.sin(angle) * r)
		makeBush(f, pos, Color3.fromRGB(60, 140, 70), 1)
		for j = 1, 3 do
			local a2 = math.random() * math.pi * 2
			makeFlower(f, pos + Vector3.new(math.cos(a2) * 1.2, 0, math.sin(a2) * 1.2), Color3.fromRGB(255, 150, 190))
		end
	end
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 3: ПУСТЫННЫЙ ОАЗИС
---------------------------------------------------------------------
local function makeCactus(parent, pos, height)
	local m = model("Cactus", parent)
	local col = Color3.fromRGB(70, 140, 70)
	block(CFrame.new(pos + Vector3.new(0, height / 2, 0)), Vector3.new(1.6, height, 1.6), col, Enum.Material.Grass, m, "Body")
	-- arms
	local armH = height * 0.55
	block(CFrame.new(pos + Vector3.new(1.4, armH, 0)), Vector3.new(1.4, 1.2, 1.2), col, Enum.Material.Grass, m, "Arm1")
	block(CFrame.new(pos + Vector3.new(2.0, armH + 1.2, 0)), Vector3.new(1.0, 2.4, 1.0), col, Enum.Material.Grass, m, "Arm1Up")
	block(CFrame.new(pos + Vector3.new(-1.4, armH - 0.8, 0)), Vector3.new(1.4, 1.2, 1.2), col, Enum.Material.Grass, m, "Arm2")
	block(CFrame.new(pos + Vector3.new(-2.0, armH + 0.2, 0)), Vector3.new(1.0, 2.0, 1.0), col, Enum.Material.Grass, m, "Arm2Up")
	return m
end

local function buildDesert(center)
	local f = folder("Zone_03_Desert", Map)
	buildZonePlatform(center, Color3.fromRGB(237, 201, 140), Enum.Material.Sand, f, "DesertFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "3. Пустынный оазис", Color3.fromRGB(255, 235, 150))

	-- дюны (сглаженные блоки)
	local dunes = {
		{off = Vector3.new(-25, 0.8, -20), size = Vector3.new(18, 2.5, 12)},
		{off = Vector3.new(25, 0.6, 22),   size = Vector3.new(16, 2.0, 10)},
		{off = Vector3.new(-18, 0.5, 26),  size = Vector3.new(14, 1.8, 10)},
		{off = Vector3.new(28, 1.0, -10),  size = Vector3.new(14, 2.8, 14)},
	}
	for _, d in ipairs(dunes) do
		local dune = block(
			CFrame.new(center + d.off + Vector3.new(0, BASE_Y, 0)),
			d.size,
			Color3.fromRGB(230, 195, 130),
			Enum.Material.Sand,
			f,
			"Dune"
		)
		dune.CanCollide = false
	end

	-- оазис
	local oasisPos = center + Vector3.new(0, BASE_Y + 0.05, 5)
	disc(oasisPos, 20, 0.35, Color3.fromRGB(70, 170, 210), Enum.Material.Glass, f, "OasisWater", 0.2)
	disc(oasisPos + Vector3.new(0, -0.1, 0), 22, 0.4, Color3.fromRGB(95, 150, 80), Enum.Material.Grass, f, "OasisRim")
	-- травка вокруг оазиса
	for i = 1, 10 do
		local a = (i / 10) * math.pi * 2
		local r = 11.5
		makeBush(f, oasisPos + Vector3.new(math.cos(a) * r, 0, math.sin(a) * r), Color3.fromRGB(65, 150, 65), 0.8)
	end

	-- пальмы
	local palms = {Vector3.new(-12, 0, -2), Vector3.new(12, 0, 0), Vector3.new(0, 0, -10), Vector3.new(-6, 0, 16), Vector3.new(10, 0, 16)}
	for i, off in ipairs(palms) do
		makePalm(f, center + off + Vector3.new(0, BASE_Y, 0), 0.9 + (i % 2) * 0.15)
	end

	-- кактусы
	local cacti = {Vector3.new(-28, 0, -28), Vector3.new(28, 0, -26), Vector3.new(-30, 0, 18), Vector3.new(26, 0, 30), Vector3.new(-14, 0, -30)}
	for i, off in ipairs(cacti) do
		makeCactus(f, center + off + Vector3.new(0, BASE_Y, 0), 4 + (i % 3))
	end

	-- камни
	for i = 1, 8 do
		local a = math.random() * math.pi * 2
		local r = 15 + math.random() * 18
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.6, math.sin(a) * r)
		makeRock(f, pos, Vector3.new(2 + math.random() * 2, 1 + math.random() * 1.5, 2 + math.random() * 2), Color3.fromRGB(190, 160, 120))
	end

	-- палатка
	local tentPos = center + Vector3.new(-20, BASE_Y, -8)
	local tent = model("Tent", f)
	-- пол
	block(CFrame.new(tentPos + Vector3.new(0, 0.1, 0)), Vector3.new(8, 0.2, 8), Color3.fromRGB(180, 140, 90), Enum.Material.Fabric, tent, "Floor")
	-- стенки-клинья (2 стороны)
	makeWedge(
		CFrame.new(tentPos + Vector3.new(-2, 2.5, 0)) * CFrame.Angles(0, math.rad(180), 0),
		Vector3.new(4, 5, 8),
		Color3.fromRGB(225, 210, 170),
		Enum.Material.Fabric,
		tent,
		"TentLeft"
	)
	makeWedge(
		CFrame.new(tentPos + Vector3.new(2, 2.5, 0)),
		Vector3.new(4, 5, 8),
		Color3.fromRGB(215, 200, 160),
		Enum.Material.Fabric,
		tent,
		"TentRight"
	)
	-- задняя стенка
	block(CFrame.new(tentPos + Vector3.new(0, 2.5, -3.9)), Vector3.new(8, 5, 0.3), Color3.fromRGB(210, 195, 155), Enum.Material.Fabric, tent, "Back")
	-- шест
	block(CFrame.new(tentPos + Vector3.new(0, 2.5, 4.2)), Vector3.new(0.3, 5, 0.3), Color3.fromRGB(110, 75, 45), Enum.Material.Wood, tent, "Pole")

	-- костёр рядом с палаткой
	local firePos = center + Vector3.new(-12, BASE_Y, -2)
	local fire = model("Campfire", f)
	for i = 1, 6 do
		local a = (i / 6) * math.pi * 2
		makeRock(fire, firePos + Vector3.new(math.cos(a) * 1.2, 0.3, math.sin(a) * 1.2), Vector3.new(1.2, 0.8, 1.2), Color3.fromRGB(100, 100, 100))
	end
	for i = 1, 3 do
		local a = (i / 3) * math.pi * 2
		block(
			CFrame.new(firePos + Vector3.new(0, 0.5, 0)) * CFrame.Angles(math.rad(20), a, 0),
			Vector3.new(0.4, 2.2, 0.4),
			Color3.fromRGB(90, 55, 30),
			Enum.Material.Wood,
			fire,
			"Log"
		)
	end
	local flame = ball(firePos + Vector3.new(0, 1.6, 0), 1.8, Color3.fromRGB(255, 140, 40), Enum.Material.Neon, fire, "Flame", 0.1)
	local fl = Instance.new("PointLight")
	fl.Color = Color3.fromRGB(255, 150, 60)
	fl.Brightness = 2
	fl.Range = 25
	fl.Shadows = false
	fl.Parent = flame
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 4: СНЕЖНЫЕ ВЕРШИНЫ
---------------------------------------------------------------------
local function makeSnowman(parent, pos)
	local m = model("Snowman", parent)
	ball(pos + Vector3.new(0, 1.5, 0), 3.2, Color3.fromRGB(245, 248, 255), Enum.Material.SmoothPlastic, m, "Base")
	ball(pos + Vector3.new(0, 3.8, 0), 2.4, Color3.fromRGB(245, 248, 255), Enum.Material.SmoothPlastic, m, "Middle")
	ball(pos + Vector3.new(0, 5.6, 0), 1.8, Color3.fromRGB(245, 248, 255), Enum.Material.SmoothPlastic, m, "Head")
	-- nose
	block(CFrame.new(pos + Vector3.new(0, 5.6, 1.0)) * CFrame.Angles(math.rad(90), 0, 0), Vector3.new(0.3, 1.0, 0.3), Color3.fromRGB(255, 140, 50), Enum.Material.SmoothPlastic, m, "Nose")
	-- eyes
	ball(pos + Vector3.new(-0.35, 5.85, 0.8), 0.25, Color3.fromRGB(30, 30, 30), Enum.Material.SmoothPlastic, m, "EyeL")
	ball(pos + Vector3.new(0.35, 5.85, 0.8), 0.25, Color3.fromRGB(30, 30, 30), Enum.Material.SmoothPlastic, m, "EyeR")
	-- hat
	block(CFrame.new(pos + Vector3.new(0, 6.6, 0)), Vector3.new(1.8, 0.25, 1.8), Color3.fromRGB(40, 40, 45), Enum.Material.SmoothPlastic, m, "HatBrim")
	block(CFrame.new(pos + Vector3.new(0, 7.2, 0)), Vector3.new(1.1, 1.2, 1.1), Color3.fromRGB(40, 40, 45), Enum.Material.SmoothPlastic, m, "HatTop")
	-- arms
	block(CFrame.new(pos + Vector3.new(-1.8, 3.9, 0)) * CFrame.Angles(0, 0, math.rad(25)), Vector3.new(2.2, 0.2, 0.2), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, m, "ArmL")
	block(CFrame.new(pos + Vector3.new(1.8, 3.9, 0)) * CFrame.Angles(0, 0, math.rad(-25)), Vector3.new(2.2, 0.2, 0.2), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, m, "ArmR")
	-- buttons
	for i = 0, 2 do
		ball(pos + Vector3.new(0, 3.2 + i * 0.6, 1.1 - i * 0.05), 0.25, Color3.fromRGB(40, 40, 40), Enum.Material.SmoothPlastic, m, "Button")
	end
	return m
end

local function buildSnow(center)
	local f = folder("Zone_04_Snow", Map)
	buildZonePlatform(center, Color3.fromRGB(235, 242, 250), Enum.Material.Snow, f, "SnowFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "4. Снежные вершины", Color3.fromRGB(190, 230, 255))

	-- снежные холмы / "горы"
	local hills = {
		{off = Vector3.new(-22, 3, -20), size = Vector3.new(26, 6, 22)},
		{off = Vector3.new(24, 4, -18),  size = Vector3.new(24, 8, 20)},
		{off = Vector3.new(-26, 2.5, 22), size = Vector3.new(20, 5, 18)},
		{off = Vector3.new(20, 2, 24),   size = Vector3.new(18, 4, 16)},
		{off = Vector3.new(0, 5, -28),   size = Vector3.new(28, 10, 20)},
	}
	for _, h in ipairs(hills) do
		-- холм из нескольких слоёв
		block(CFrame.new(center + h.off + Vector3.new(0, BASE_Y, 0)), h.size, Color3.fromRGB(240, 245, 252), Enum.Material.Snow, f, "Hill")
		block(
			CFrame.new(center + h.off + Vector3.new(0, BASE_Y + h.size.Y * 0.35, 0)),
			Vector3.new(h.size.X * 0.6, h.size.Y * 0.5, h.size.Z * 0.6),
			Color3.fromRGB(248, 250, 255),
			Enum.Material.Snow,
			f,
			"HillTop"
		)
		-- ледяная шапка на больших
		if h.size.Y >= 6 then
			block(
				CFrame.new(center + h.off + Vector3.new(0, BASE_Y + h.size.Y * 0.65, 0)),
				Vector3.new(h.size.X * 0.25, h.size.Y * 0.35, h.size.Z * 0.25),
				Color3.fromRGB(210, 235, 255),
				Enum.Material.Ice,
				f,
				"IceCap"
			)
		end
	end

	-- заснеженные ели
	local pines = {
		Vector3.new(-10, 0, 5), Vector3.new(10, 0, 8), Vector3.new(-5, 0, 22),
		Vector3.new(6, 0, -5), Vector3.new(-18, 0, -2), Vector3.new(18, 0, 0),
		Vector3.new(-30, 0, 6), Vector3.new(30, 0, 10),
	}
	for i, off in ipairs(pines) do
		local pos = center + off + Vector3.new(0, BASE_Y, 0)
		makePine(f, pos, 0.9 + (i % 3) * 0.15)
		-- снежная шапка на макушке
		ball(pos + Vector3.new(0, 10 * (0.9 + (i % 3) * 0.15), 0), 1.5, Color3.fromRGB(245, 248, 255), Enum.Material.Snow, f, "SnowCap")
	end

	-- замёрзший пруд
	local pondPos = center + Vector3.new(8, BASE_Y + 0.08, 18)
	disc(pondPos, 14, 0.3, Color3.fromRGB(180, 225, 255), Enum.Material.Ice, f, "FrozenPond", 0.15)
	disc(pondPos + Vector3.new(0, -0.1, 0), 15.2, 0.3, Color3.fromRGB(210, 225, 235), Enum.Material.Snow, f, "PondRim")

	-- снеговик
	makeSnowman(f, center + Vector3.new(-8, BASE_Y, 10))

	-- ледяные кристаллы
	for i = 1, 8 do
		local a = math.random() * math.pi * 2
		local r = 10 + math.random() * 22
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y, math.sin(a) * r)
		makeCrystal(f, pos, 2 + math.random() * 3, Color3.fromRGB(180, 230, 255), Enum.Material.Ice)
	end

	-- сугробы (маленькие округлые)
	for i = 1, 12 do
		local a = math.random() * math.pi * 2
		local r = 5 + math.random() * 30
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.3, math.sin(a) * r)
		ball(pos, 2 + math.random() * 1.5, Color3.fromRGB(245, 248, 255), Enum.Material.Snow, f, "SnowPile")
	end

	-- парящие снежинки
	for i = 1, 12 do
		local a = math.random() * math.pi * 2
		local r = math.random() * 30
		local y = BASE_Y + 3 + math.random() * 8
		local flake = part({
			Position = center + Vector3.new(math.cos(a) * r, y, math.sin(a) * r),
			Size = Vector3.new(0.5, 0.5, 0.5),
			Color = Color3.fromRGB(255, 255, 255),
			Material = Enum.Material.Neon,
			Shape = Enum.PartType.Ball,
			Parent = f,
			Name = "Snowflake",
			Transparency = 0.2,
			CanCollide = false,
		})
	end
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 5: ВУЛКАНИЧЕСКИЕ ЗЕМЛИ
---------------------------------------------------------------------
local function buildVolcano(center)
	local f = folder("Zone_05_Volcano", Map)
	buildZonePlatform(center, Color3.fromRGB(55, 50, 50), Enum.Material.Basalt, f, "VolcanoFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "5. Вулканические земли", Color3.fromRGB(255, 140, 90))

	-- главный вулкан
	local vPos = center + Vector3.new(0, BASE_Y, -8)
	local volcano = model("Volcano", f)
	-- основание
	block(CFrame.new(vPos + Vector3.new(0, 2, 0)), Vector3.new(38, 4, 38), Color3.fromRGB(60, 50, 48), Enum.Material.Basalt, volcano, "Base1")
	block(CFrame.new(vPos + Vector3.new(0, 5, 0)), Vector3.new(28, 4, 28), Color3.fromRGB(65, 52, 48), Enum.Material.Basalt, volcano, "Base2")
	block(CFrame.new(vPos + Vector3.new(0, 8, 0)), Vector3.new(20, 4, 20), Color3.fromRGB(70, 55, 50), Enum.Material.Basalt, volcano, "Base3")
	block(CFrame.new(vPos + Vector3.new(0, 11, 0)), Vector3.new(13, 4, 13), Color3.fromRGB(75, 58, 52), Enum.Material.Basalt, volcano, "Base4")
	-- кратер (обод)
	local craterY = 13.2
	local rimColor = Color3.fromRGB(80, 60, 55)
	for _, off in ipairs({
		{Vector3.new(0, craterY, -5.5), Vector3.new(13, 2, 2)},
		{Vector3.new(0, craterY, 5.5),  Vector3.new(13, 2, 2)},
		{Vector3.new(-5.5, craterY, 0), Vector3.new(2, 2, 9)},
		{Vector3.new(5.5, craterY, 0),  Vector3.new(2, 2, 9)},
	}) do
		block(CFrame.new(vPos + off[1]), off[2], rimColor, Enum.Material.Basalt, volcano, "Rim")
	end
	-- лава в кратере
	local lava = block(
		CFrame.new(vPos + Vector3.new(0, 12.8, 0)),
		Vector3.new(9, 1.2, 9),
		Color3.fromRGB(255, 110, 30),
		Enum.Material.Neon,
		volcano,
		"Lava"
	)
	local lavaLight = Instance.new("PointLight")
	lavaLight.Color = Color3.fromRGB(255, 120, 40)
	lavaLight.Brightness = 3
	lavaLight.Range = 50
	lavaLight.Shadows = false
	lavaLight.Parent = lava

	-- лавовые реки/лужи
	local lavaPools = {
		{off = Vector3.new(-24, 0.1, 18), size = Vector3.new(14, 0.4, 8)},
		{off = Vector3.new(22, 0.1, 20),  size = Vector3.new(12, 0.4, 10)},
		{off = Vector3.new(-20, 0.1, -28), size = Vector3.new(10, 0.4, 8)},
		{off = Vector3.new(26, 0.1, -28), size = Vector3.new(8, 0.4, 12)},
	}
	for i, lp in ipairs(lavaPools) do
		local pool = block(
			CFrame.new(center + lp.off + Vector3.new(0, BASE_Y, 0)),
			lp.size,
			Color3.fromRGB(255, 100, 30),
			Enum.Material.Neon,
			f,
			"LavaPool" .. i
		)
		pool.CanCollide = false
		local pl = Instance.new("PointLight")
		pl.Color = Color3.fromRGB(255, 120, 40)
		pl.Brightness = 1.5
		pl.Range = 25
		pl.Shadows = false
		pl.Parent = pool
		-- каменная окантовка
		block(
			CFrame.new(center + lp.off + Vector3.new(0, BASE_Y - 0.05, 0)),
			lp.size + Vector3.new(1.5, 0.1, 1.5),
			Color3.fromRGB(50, 45, 45),
			Enum.Material.Basalt,
			f,
			"LavaPoolRim" .. i
		)
	end

	-- обсидиановые шипы
	for i = 1, 12 do
		local a = math.random() * math.pi * 2
		local r = 16 + math.random() * 18
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y, math.sin(a) * r)
		local h = 2.5 + math.random() * 4
		local spike = block(
			CFrame.new(pos + Vector3.new(0, h / 2, 0)) * CFrame.Angles(math.rad(math.random(-20, 20)), math.rad(math.random(0, 180)), math.rad(math.random(-20, 20))),
			Vector3.new(h * 0.3, h, h * 0.3),
			Color3.fromRGB(35, 30, 35),
			Enum.Material.Obsidian,
			f,
			"ObsidianSpike"
		)
	end

	-- "дым" (тёмные полупрозрачные шары над кратером)
	for i = 1, 6 do
		local off = Vector3.new(math.random(-2, 2), 15 + i * 2.2, math.random(-2, 2))
		local smoke = ball(vPos + off, 2.5 + i * 0.4, Color3.fromRGB(80, 80, 85), Enum.Material.SmoothPlastic, f, "Smoke", 0.45)
		smoke.CanCollide = false
	end

	-- обугленные деревья
	for _, off in ipairs({Vector3.new(-30, 0, 5), Vector3.new(30, 0, 8), Vector3.new(-28, 0, -15), Vector3.new(28, 0, 28)}) do
		local pos = center + off + Vector3.new(0, BASE_Y, 0)
		local m = model("BurntTree", f)
		block(CFrame.new(pos + Vector3.new(0, 3, 0)) * CFrame.Angles(math.rad(5), 0, math.rad(-5)), Vector3.new(1, 6, 1), Color3.fromRGB(45, 35, 30), Enum.Material.Slate, m, "Trunk")
		block(CFrame.new(pos + Vector3.new(1.2, 5.5, 0)) * CFrame.Angles(0, 0, math.rad(-45)), Vector3.new(0.5, 2.5, 0.5), Color3.fromRGB(45, 35, 30), Enum.Material.Slate, m, "Branch1")
		block(CFrame.new(pos + Vector3.new(-1, 5, 0.5)) * CFrame.Angles(math.rad(30), 0, math.rad(35)), Vector3.new(0.5, 2.2, 0.5), Color3.fromRGB(45, 35, 30), Enum.Material.Slate, m, "Branch2")
	end

	-- тлеющие угли
	for i = 1, 10 do
		local a = math.random() * math.pi * 2
		local r = 10 + math.random() * 24
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.15, math.sin(a) * r)
		local ember = block(
			CFrame.new(pos) * CFrame.Angles(math.rad(math.random(0, 30)), math.rad(math.random(0, 180)), 0),
			Vector3.new(1.5 + math.random(), 0.4, 1.2 + math.random()),
			Color3.fromRGB(255, 90, 30),
			Enum.Material.Neon,
			f,
			"Ember"
		)
		ember.Transparency = 0.2
	end
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 6: ХРУСТАЛЬНАЯ ПЕЩЕРА
---------------------------------------------------------------------
local function buildCrystalCave(center)
	local f = folder("Zone_06_Crystal", Map)
	buildZonePlatform(center, Color3.fromRGB(70, 60, 80), Enum.Material.Rock, f, "CaveFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "6. Хрустальная пещера", Color3.fromRGB(210, 170, 255))

	-- скальные стены по периметру (пещерный вид)
	local wallColor = Color3.fromRGB(75, 65, 85)
	local wallH = 14
	local s = ZONE_HALF * 2
	local t = 3
	local dirToSpawn = towardSpawn(center)

	local function buildWallWithDoor(wallPos, wallSize, isFront)
		if not isFront then
			block(CFrame.new(center + wallPos + Vector3.new(0, BASE_Y, 0)), wallSize, wallColor, Enum.Material.Rock, f, "CaveWall")
			return
		end
		-- стена с проёмом: две боковые части + перекладина сверху
		local doorW, doorH = 10, 9
		if wallSize.X > wallSize.Z then
			-- горизонтальная стена (вдоль X)
			local sideW = (wallSize.X - doorW) / 2
			for sx = -1, 1, 2 do
				block(
					CFrame.new(center + wallPos + Vector3.new(sx * (doorW/2 + sideW/2), BASE_Y, 0)),
					Vector3.new(sideW, wallH, wallSize.Z),
					wallColor, Enum.Material.Rock, f, "CaveWall"
				)
			end
			-- перекладина над дверью
			block(
				CFrame.new(center + wallPos + Vector3.new(0, BASE_Y + doorH + (wallH - doorH)/2, 0)),
				Vector3.new(doorW, wallH - doorH, wallSize.Z),
				wallColor, Enum.Material.Rock, f, "CaveWallTop"
			)
		else
			-- вертикальная стена (вдоль Z)
			local sideD = (wallSize.Z - doorW) / 2
			for sz = -1, 1, 2 do
				block(
					CFrame.new(center + wallPos + Vector3.new(0, BASE_Y, sz * (doorW/2 + sideD/2))),
					Vector3.new(wallSize.X, wallH, sideD),
					wallColor, Enum.Material.Rock, f, "CaveWall"
				)
			end
			block(
				CFrame.new(center + wallPos + Vector3.new(0, BASE_Y + doorH + (wallH - doorH)/2, 0)),
				Vector3.new(wallSize.X, wallH - doorH, doorW),
				wallColor, Enum.Material.Rock, f, "CaveWallTop"
			)
		end
	end

	local wallDefs = {
		{pos = Vector3.new(0, wallH/2, -ZONE_HALF + t/2), size = Vector3.new(s, wallH, t), normal = Vector3.new(0, 0, -1)},
		{pos = Vector3.new(0, wallH/2, ZONE_HALF - t/2),  size = Vector3.new(s, wallH, t), normal = Vector3.new(0, 0, 1)},
		{pos = Vector3.new(-ZONE_HALF + t/2, wallH/2, 0), size = Vector3.new(t, wallH, s - t*2), normal = Vector3.new(-1, 0, 0)},
		{pos = Vector3.new(ZONE_HALF - t/2, wallH/2, 0),  size = Vector3.new(t, wallH, s - t*2), normal = Vector3.new(1, 0, 0)},
	}
	-- выбираем стену, которая смотрит в сторону спавна
	local frontIdx = 1
	local bestDot = -999
	for i, w in ipairs(wallDefs) do
		local d = w.normal:Dot(dirToSpawn)
		if d > bestDot then bestDot = d; frontIdx = i end
	end
	for i, w in ipairs(wallDefs) do
		buildWallWithDoor(w.pos, w.size, i == frontIdx)
	end

	-- неровности на стенах (выступы)
	for i = 1, 16 do
		local side = math.random(1, 4)
		local rx, rz
		if side == 1 then rx = math.random(-38, 38); rz = -ZONE_HALF + 3
		elseif side == 2 then rx = math.random(-38, 38); rz = ZONE_HALF - 3
		elseif side == 3 then rx = -ZONE_HALF + 3; rz = math.random(-38, 38)
		else rx = ZONE_HALF - 3; rz = math.random(-38, 38) end
		local rh = 2 + math.random() * 6
		makeRock(f, center + Vector3.new(rx, BASE_Y + rh/2, rz), Vector3.new(3 + math.random()*3, rh, 3 + math.random()*3), Color3.fromRGB(85, 75, 95))
	end

	-- потолочные "сталактиты"
	for i = 1, 10 do
		local a = math.random() * math.pi * 2
		local r = math.random() * 28
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + wallH - 1, math.sin(a) * r)
		local h = 2 + math.random() * 4
		local stal = block(
			CFrame.new(pos - Vector3.new(0, h/2, 0)),
			Vector3.new(1.2 + math.random(), h, 1.2 + math.random()),
			Color3.fromRGB(90, 80, 100),
			Enum.Material.Rock,
			f,
			"Stalactite"
		)
	end

	-- большие кристаллические кластеры
	local crystalColors = {
		Color3.fromRGB(170, 100, 255),
		Color3.fromRGB(100, 180, 255),
		Color3.fromRGB(255, 120, 220),
		Color3.fromRGB(120, 255, 200),
	}
	local clusters = {
		Vector3.new(-20, 0, -18), Vector3.new(20, 0, -15), Vector3.new(-22, 0, 18),
		Vector3.new(22, 0, 20),   Vector3.new(0, 0, 0),     Vector3.new(-10, 0, 22),
		Vector3.new(12, 0, -24),  Vector3.new(-28, 0, 0),
	}
	for i, off in ipairs(clusters) do
		local col = crystalColors[(i % #crystalColors) + 1]
		local pos = center + off + Vector3.new(0, BASE_Y, 0)
		makeCrystal(f, pos, 4 + (i % 4) * 1.5, col, Enum.Material.Neon)
		-- свечение у основания
		addLight(f, pos + Vector3.new(0, 3, 0), col, 1.2, 20)
	end

	-- маленькие кристаллы россыпью
	for i = 1, 18 do
		local a = math.random() * math.pi * 2
		local r = 5 + math.random() * 30
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y, math.sin(a) * r)
		local col = crystalColors[(i % #crystalColors) + 1]
		makeCrystal(f, pos, 1.2 + math.random() * 1.8, col, Enum.Material.Neon)
	end

	-- светящиеся "драгоценные" камни на полу
	for i = 1, 14 do
		local a = math.random() * math.pi * 2
		local r = 5 + math.random() * 28
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.3, math.sin(a) * r)
		local col = crystalColors[(i % #crystalColors) + 1]
		local gem = ball(pos, 0.8 + math.random() * 0.6, col, Enum.Material.Neon, f, "Gem", 0.1)
		gem.CanCollide = false
	end

	-- каменные колонны
	for _, off in ipairs({Vector3.new(-12, 0, -10), Vector3.new(12, 0, -10), Vector3.new(-12, 0, 12), Vector3.new(12, 0, 12)}) do
		local p = center + off + Vector3.new(0, BASE_Y, 0)
		block(CFrame.new(p + Vector3.new(0, 5, 0)), Vector3.new(3, 10, 3), Color3.fromRGB(80, 70, 90), Enum.Material.Rock, f, "Pillar")
		block(CFrame.new(p + Vector3.new(0, 10.5, 0)), Vector3.new(4.5, 1, 4.5), Color3.fromRGB(90, 80, 100), Enum.Material.Rock, f, "PillarCap")
		-- кристалл на колонне
		makeCrystal(f, p + Vector3.new(0, 11, 0), 2.5, crystalColors[1], Enum.Material.Neon)
	end

	-- центральный большой кристалл
	local bigPos = center + Vector3.new(0, BASE_Y, 5)
	makeCrystal(f, bigPos, 8, Color3.fromRGB(180, 120, 255), Enum.Material.Neon)
	addLight(f, bigPos + Vector3.new(0, 5, 0), Color3.fromRGB(180, 130, 255), 2.5, 35)
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 7: ТРОПИЧЕСКИЙ ПЛЯЖ
---------------------------------------------------------------------
local function buildBeach(center)
	local f = folder("Zone_07_Beach", Map)
	buildZonePlatform(center, Color3.fromRGB(238, 214, 155), Enum.Material.Sand, f, "BeachFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "7. Тропический пляж", Color3.fromRGB(255, 245, 160))

	-- море (одна сторона зоны)
	local sea = block(
		CFrame.new(center + Vector3.new(0, BASE_Y - 0.3, ZONE_HALF - 14)),
		Vector3.new(ZONE_HALF * 2, 1.4, 28),
		Color3.fromRGB(60, 160, 220),
		Enum.Material.Glass,
		f,
		"Sea"
	)
	sea.Transparency = 0.25
	sea.CanCollide = false
	-- глубина моря (подложка)
	block(
		CFrame.new(center + Vector3.new(0, BASE_Y - 1.2, ZONE_HALF - 14)),
		Vector3.new(ZONE_HALF * 2, 1, 28),
		Color3.fromRGB(40, 120, 180),
		Enum.Material.Sand,
		f,
		"SeaBed"
	)
	-- пена на берегу
	for i = 1, 10 do
		local x = -ZONE_HALF + 6 + i * 7
		local z = ZONE_HALF - 28 + (i % 2) * 1.5
		local foam = block(
			CFrame.new(center + Vector3.new(x, BASE_Y + 0.08, z)),
			Vector3.new(5, 0.15, 1.8),
			Color3.fromRGB(235, 248, 255),
			Enum.Material.SmoothPlastic,
			f,
			"Foam"
		)
		foam.Transparency = 0.3
		foam.CanCollide = false
	end

	-- пальмы
	local palms = {
		Vector3.new(-28, 0, -24), Vector3.new(-18, 0, -10), Vector3.new(24, 0, -22),
		Vector3.new(30, 0, -5),   Vector3.new(-30, 0, 5),   Vector3.new(28, 0, 8),
	}
	for i, off in ipairs(palms) do
		makePalm(f, center + off + Vector3.new(0, BASE_Y, 0), 0.9 + (i % 3) * 0.1)
	end

	-- зонтик
	local umbrellaPos = center + Vector3.new(-10, BASE_Y, -18)
	local umb = model("Umbrella", f)
	block(CFrame.new(umbrellaPos + Vector3.new(0, 3.5, 0)), Vector3.new(0.35, 7, 0.35), Color3.fromRGB(220, 220, 220), Enum.Material.Metal, umb, "Pole")
	-- купол из клиньев/блоков (упрощённо - разноцветные сегменты)
	local colors = {Color3.fromRGB(255, 80, 80), Color3.fromRGB(255, 255, 255)}
	for i = 1, 8 do
		local ang = (i / 8) * math.pi * 2
		local seg = block(
			CFrame.new(umbrellaPos + Vector3.new(math.cos(ang) * 2, 6.8, math.sin(ang) * 2)) * CFrame.Angles(math.rad(20), -ang, 0),
			Vector3.new(2.2, 0.25, 3.8),
			colors[(i % 2) + 1],
			Enum.Material.Fabric,
			umb,
			"Canopy"
		)
	end
	block(CFrame.new(umbrellaPos + Vector3.new(0, 7.2, 0)), Vector3.new(1.2, 0.4, 1.2), Color3.fromRGB(255, 80, 80), Enum.Material.SmoothPlastic, umb, "Top")

	-- пляжное полотенце
	local towel = block(
		CFrame.new(center + Vector3.new(-10, BASE_Y + 0.12, -12)) * CFrame.Angles(0, math.rad(15), 0),
		Vector3.new(4, 0.1, 7),
		Color3.fromRGB(80, 170, 255),
		Enum.Material.Fabric,
		f,
		"Towel"
	)
	towel.CanCollide = false
	block(
		CFrame.new(center + Vector3.new(-10, BASE_Y + 0.13, -12)) * CFrame.Angles(0, math.rad(15), 0),
		Vector3.new(4, 0.11, 1),
		Color3.fromRGB(255, 255, 255),
		Enum.Material.Fabric,
		f,
		"TowelStripe"
	).CanCollide = false

	-- второе полотенце
	local towel2 = block(
		CFrame.new(center + Vector3.new(-4, BASE_Y + 0.12, -13)) * CFrame.Angles(0, math.rad(-10), 0),
		Vector3.new(4, 0.1, 7),
		Color3.fromRGB(255, 140, 100),
		Enum.Material.Fabric,
		f,
		"Towel2"
	)
	towel2.CanCollide = false

	-- шезлонг
	local chairPos = center + Vector3.new(8, BASE_Y, -18)
	local chair = model("BeachChair", f)
	block(CFrame.new(chairPos + Vector3.new(0, 1.2, 0)) * CFrame.Angles(math.rad(-15), 0, 0), Vector3.new(3.5, 0.3, 7), Color3.fromRGB(240, 240, 240), Enum.Material.Fabric, chair, "Seat")
	block(CFrame.new(chairPos + Vector3.new(0, 2.2, -2.8)) * CFrame.Angles(math.rad(-70), 0, 0), Vector3.new(3.5, 0.3, 3), Color3.fromRGB(240, 240, 240), Enum.Material.Fabric, chair, "Back")
	for _, sx in ipairs({-1.5, 1.5}) do
		block(CFrame.new(chairPos + Vector3.new(sx, 0.6, 2.5)), Vector3.new(0.25, 1.2, 0.25), Color3.fromRGB(140, 100, 60), Enum.Material.Wood, chair, "Leg")
		block(CFrame.new(chairPos + Vector3.new(sx, 0.6, -2.5)), Vector3.new(0.25, 1.2, 0.25), Color3.fromRGB(140, 100, 60), Enum.Material.Wood, chair, "Leg")
	end

	-- доска для сёрфа
	local board = block(
		CFrame.new(center + Vector3.new(20, BASE_Y + 1.1, -10)) * CFrame.Angles(math.rad(-15), math.rad(25), math.rad(90)),
		Vector3.new(0.3, 7, 1.8),
		Color3.fromRGB(255, 200, 60),
		Enum.Material.SmoothPlastic,
		f,
		"Surfboard"
	)
	block(
		CFrame.new(center + Vector3.new(20, BASE_Y + 1.1, -10)) * CFrame.Angles(math.rad(-15), math.rad(25), math.rad(90)),
		Vector3.new(0.32, 3, 0.5),
		Color3.fromRGB(255, 120, 60),
		Enum.Material.SmoothPlastic,
		f,
		"SurfStripe"
	)

	-- ракушки
	for i = 1, 10 do
		local a = math.random() * math.pi * 2
		local r = 6 + math.random() * 22
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.2, math.sin(a) * r)
		-- держим ракушки на сухой части
		if pos.Z < center.Z + ZONE_HALF - 30 then
			ball(pos, 0.6 + math.random() * 0.4, Color3.fromRGB(255, 235, 215), Enum.Material.SmoothPlastic, f, "Shell")
		end
	end

	-- песочный замок
	local castlePos = center + Vector3.new(18, BASE_Y, -24)
	local castle = model("SandCastle", f)
	block(CFrame.new(castlePos + Vector3.new(0, 1.2, 0)), Vector3.new(6, 2.4, 5), Color3.fromRGB(230, 200, 140), Enum.Material.Sand, castle, "Base")
	for _, off in ipairs({Vector3.new(-2.2, 2.8, -1.8), Vector3.new(2.2, 2.8, -1.8), Vector3.new(-2.2, 2.8, 1.8), Vector3.new(2.2, 2.8, 1.8)}) do
		block(CFrame.new(castlePos + off), Vector3.new(1.4, 2.4, 1.4), Color3.fromRGB(235, 205, 145), Enum.Material.Sand, castle, "Tower")
		ball(castlePos + off + Vector3.new(0, 1.5, 0), 1.2, Color3.fromRGB(235, 205, 145), Enum.Material.Sand, castle, "TowerTop")
	end
	block(CFrame.new(castlePos + Vector3.new(0, 0.9, 2.6)), Vector3.new(1.8, 1.8, 0.5), Color3.fromRGB(215, 185, 125), Enum.Material.Sand, castle, "Door")

	-- камни у берега
	for i = 1, 5 do
		local pos = center + Vector3.new(-30 + i * 6, BASE_Y + 0.4, ZONE_HALF - 30)
		makeRock(f, pos, Vector3.new(2 + math.random(), 1.2, 1.5 + math.random()), Color3.fromRGB(160, 150, 135))
	end
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 8: СРЕДНЕВЕКОВАЯ ДЕРЕВНЯ
---------------------------------------------------------------------
local function makeBarrel(parent, pos)
	local m = model("Barrel", parent)
	local b = cylinder(
		CFrame.new(pos + Vector3.new(0, 1.5, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		Vector3.new(3, 2.4, 2.4),
		Color3.fromRGB(130, 85, 50),
		Enum.Material.Wood,
		m,
		"BarrelBody"
	)
	-- hoops
	for _, y in ipairs({0.5, 1.5, 2.5}) do
		local hoop = cylinder(
			CFrame.new(pos + Vector3.new(0, y, 0)) * CFrame.Angles(0, 0, math.rad(90)),
			Vector3.new(0.15, 2.55, 2.55),
			Color3.fromRGB(70, 70, 75),
			Enum.Material.Metal,
			m,
			"Hoop"
		)
	end
	return m
end

local function makeCrate(parent, pos, size)
	size = size or 2.5
	local m = model("Crate", parent)
	block(CFrame.new(pos + Vector3.new(0, size/2, 0)), Vector3.new(size, size, size), Color3.fromRGB(150, 100, 60), Enum.Material.WoodPlanks, m, "CrateBox")
	-- cross planks
	local s = size + 0.05
	block(CFrame.new(pos + Vector3.new(0, size/2, size/2)), Vector3.new(s * 0.9, s * 0.2, 0.1), Color3.fromRGB(120, 80, 45), Enum.Material.Wood, m, "Trim")
	block(CFrame.new(pos + Vector3.new(0, size/2, -size/2)), Vector3.new(s * 0.9, s * 0.2, 0.1), Color3.fromRGB(120, 80, 45), Enum.Material.Wood, m, "Trim")
	return m
end

local function buildMedieval(center)
	local f = folder("Zone_08_Medieval", Map)
	buildZonePlatform(center, Color3.fromRGB(120, 115, 105), Enum.Material.Cobblestone, f, "VillageFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "8. Средневековая деревня", Color3.fromRGB(230, 200, 150))

	-- небольшой дом
	local housePos = center + Vector3.new(-18, BASE_Y, -12)
	local house = model("House", f)
	local hw, hd, hh = 16, 14, 8
	-- стены
	block(CFrame.new(housePos + Vector3.new(0, hh/2, 0)), Vector3.new(hw, hh, hd), Color3.fromRGB(210, 190, 160), Enum.Material.Brick, house, "Walls")
	-- крыша (две наклонные плиты через wedges)
	makeWedge(
		CFrame.new(housePos + Vector3.new(-hw/4, hh + 3, 0)) * CFrame.Angles(0, math.rad(180), 0),
		Vector3.new(hw/2, 6, hd + 1),
		Color3.fromRGB(140, 65, 50),
		Enum.Material.Slate,
		house,
		"RoofL"
	)
	makeWedge(
		CFrame.new(housePos + Vector3.new(hw/4, hh + 3, 0)),
		Vector3.new(hw/2, 6, hd + 1),
		Color3.fromRGB(130, 60, 45),
		Enum.Material.Slate,
		house,
		"RoofR"
	)
	-- конёк крыши
	block(CFrame.new(housePos + Vector3.new(0, hh + 6, 0)), Vector3.new(1.2, 0.8, hd + 1.5), Color3.fromRGB(100, 50, 40), Enum.Material.Slate, house, "RoofRidge")
	-- дверь
	block(CFrame.new(housePos + Vector3.new(0, 2.5, hd/2 + 0.1)), Vector3.new(3, 5, 0.4), Color3.fromRGB(90, 55, 30), Enum.Material.Wood, house, "Door")
	ball(housePos + Vector3.new(1, 2.5, hd/2 + 0.4), 0.3, Color3.fromRGB(220, 190, 80), Enum.Material.Metal, house, "Doorknob")
	-- окна
	for _, wx in ipairs({-4.5, 4.5}) do
		block(CFrame.new(housePos + Vector3.new(wx, 5, hd/2 + 0.1)), Vector3.new(2.5, 2.5, 0.3), Color3.fromRGB(180, 225, 255), Enum.Material.Glass, house, "Window")
		block(CFrame.new(housePos + Vector3.new(wx, 5, hd/2 + 0.15)), Vector3.new(2.8, 0.2, 0.2), Color3.fromRGB(90, 55, 30), Enum.Material.Wood, house, "WindowFrame")
		block(CFrame.new(housePos + Vector3.new(wx, 5, hd/2 + 0.15)), Vector3.new(0.2, 2.8, 0.2), Color3.fromRGB(90, 55, 30), Enum.Material.Wood, house, "WindowFrame")
	end
	-- труба
	block(CFrame.new(housePos + Vector3.new(5, hh + 5, -3)), Vector3.new(2, 6, 2), Color3.fromRGB(130, 75, 65), Enum.Material.Brick, house, "Chimney")
	-- дым из трубы
	for i = 1, 3 do
		local smoke = ball(housePos + Vector3.new(5 + i * 0.3, hh + 8 + i * 1.5, -3), 1.2 + i * 0.3, Color3.fromRGB(200, 200, 200), Enum.Material.SmoothPlastic, f, "Smoke", 0.5)
		smoke.CanCollide = false
	end

	-- колодец
	local wellPos = center + Vector3.new(15, BASE_Y, 5)
	local well = model("Well", f)
	cylinder(CFrame.new(wellPos + Vector3.new(0, 1.2, 0)) * CFrame.Angles(0, 0, math.rad(90)), Vector3.new(2.4, 6, 6), Color3.fromRGB(140, 135, 125), Enum.Material.Cobblestone, well, "WellBase")
	cylinder(CFrame.new(wellPos + Vector3.new(0, 1.2, 0)) * CFrame.Angles(0, 0, math.rad(90)), Vector3.new(2.0, 4.2, 4.2), Color3.fromRGB(60, 130, 190), Enum.Material.Glass, well, "WellWater")
	-- столбы
	for _, sx in ipairs({-2.2, 2.2}) do
		block(CFrame.new(wellPos + Vector3.new(sx, 3.5, 0)), Vector3.new(0.7, 5, 0.7), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, well, "Post")
	end
	-- крыша колодца
	block(CFrame.new(wellPos + Vector3.new(0, 6.2, 0)), Vector3.new(6.5, 0.5, 4), Color3.fromRGB(120, 60, 45), Enum.Material.Slate, well, "Roof")
	makeWedge(CFrame.new(wellPos + Vector3.new(-1.5, 7.2, 0)) * CFrame.Angles(0, math.rad(180), 0), Vector3.new(3, 2, 4.2), Color3.fromRGB(130, 65, 50), Enum.Material.Slate, well, "RoofL")
	makeWedge(CFrame.new(wellPos + Vector3.new(1.5, 7.2, 0)), Vector3.new(3, 2, 4.2), Color3.fromRGB(120, 60, 45), Enum.Material.Slate, well, "RoofR")
	-- ведро
	block(CFrame.new(wellPos + Vector3.new(0, 4.8, 0)), Vector3.new(0.2, 2.5, 0.2), Color3.fromRGB(90, 90, 95), Enum.Material.Metal, well, "Rope")
	block(CFrame.new(wellPos + Vector3.new(0, 3.4, 0)), Vector3.new(1, 1, 1), Color3.fromRGB(110, 110, 115), Enum.Material.Metal, well, "Bucket")

	-- рыночный прилавок
	local stallPos = center + Vector3.new(18, BASE_Y, -18)
	local stall = model("MarketStall", f)
	block(CFrame.new(stallPos + Vector3.new(0, 1.5, 0)), Vector3.new(8, 0.4, 4), Color3.fromRGB(140, 95, 55), Enum.Material.Wood, stall, "Counter")
	for _, sx in ipairs({-3.5, 3.5}) do
		for _, sz in ipairs({-1.5, 1.5}) do
			block(CFrame.new(stallPos + Vector3.new(sx, 0.75, sz)), Vector3.new(0.4, 1.5, 0.4), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, stall, "Leg")
		end
	end
	-- стойки навеса
	for _, sx in ipairs({-3.5, 3.5}) do
		block(CFrame.new(stallPos + Vector3.new(sx, 3.5, -1.5)), Vector3.new(0.4, 4.5, 0.4), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, stall, "Pole")
	end
	-- навес
	block(CFrame.new(stallPos + Vector3.new(0, 5.8, -0.2)) * CFrame.Angles(math.rad(15), 0, 0), Vector3.new(8.5, 0.25, 5), Color3.fromRGB(180, 60, 60), Enum.Material.Fabric, stall, "Awning")
	-- полоски на навесе
	block(CFrame.new(stallPos + Vector3.new(-2, 5.81, -0.2)) * CFrame.Angles(math.rad(15), 0, 0), Vector3.new(1.2, 0.26, 5), Color3.fromRGB(245, 235, 220), Enum.Material.Fabric, stall, "Stripe")
	block(CFrame.new(stallPos + Vector3.new(2, 5.81, -0.2)) * CFrame.Angles(math.rad(15), 0, 0), Vector3.new(1.2, 0.26, 5), Color3.fromRGB(245, 235, 220), Enum.Material.Fabric, stall, "Stripe")
	-- товары
	ball(stallPos + Vector3.new(-2, 2.1, 0), 0.9, Color3.fromRGB(220, 60, 50), Enum.Material.SmoothPlastic, stall, "Apple")
	ball(stallPos + Vector3.new(-1, 2.1, 0.3), 0.9, Color3.fromRGB(240, 190, 50), Enum.Material.SmoothPlastic, stall, "Lemon")
	ball(stallPos + Vector3.new(0, 2.1, -0.2), 0.9, Color3.fromRGB(80, 180, 70), Enum.Material.SmoothPlastic, stall, "Apple2")
	makeCrate(stall, stallPos + Vector3.new(2.5, 0, 0), 1.8)

	-- бочки и ящики
	makeBarrel(f, center + Vector3.new(26, BASE_Y, -8))
	makeBarrel(f, center + Vector3.new(28, BASE_Y, -5))
	makeCrate(f, center + Vector3.new(24, BASE_Y, 0), 2.2)
	makeCrate(f, center + Vector3.new(24, BASE_Y + 2.2, 0), 1.8)
	makeCrate(f, center + Vector3.new(-28, BASE_Y, 18), 2.5)
	makeBarrel(f, center + Vector3.new(-24, BASE_Y, 22))

	-- забор
	local fenceZ = 30
	for i = -4, 4 do
		local x = i * 4
		-- столб
		block(CFrame.new(center + Vector3.new(x, BASE_Y + 1.5, fenceZ)), Vector3.new(0.6, 3, 0.6), Color3.fromRGB(120, 80, 45), Enum.Material.Wood, f, "FencePost")
		-- перекладины
		if i < 4 then
			block(CFrame.new(center + Vector3.new(x + 2, BASE_Y + 2.2, fenceZ)), Vector3.new(4.2, 0.35, 0.25), Color3.fromRGB(130, 90, 55), Enum.Material.Wood, f, "FenceRail")
			block(CFrame.new(center + Vector3.new(x + 2, BASE_Y + 1.0, fenceZ)), Vector3.new(4.2, 0.35, 0.25), Color3.fromRGB(130, 90, 55), Enum.Material.Wood, f, "FenceRail")
		end
	end

	-- факелы у дома
	for _, off in ipairs({Vector3.new(-24, 0, -4), Vector3.new(-12, 0, -4), Vector3.new(10, 0, 10)}) do
		local pos = center + off + Vector3.new(0, BASE_Y, 0)
		local m = model("Torch", f)
		block(CFrame.new(pos + Vector3.new(0, 2, 0)), Vector3.new(0.5, 4, 0.5), Color3.fromRGB(90, 60, 35), Enum.Material.Wood, m, "Stick")
		local flame = ball(pos + Vector3.new(0, 4.3, 0), 1.1, Color3.fromRGB(255, 160, 50), Enum.Material.Neon, m, "Flame", 0.1)
		local light = Instance.new("PointLight")
		light.Color = Color3.fromRGB(255, 170, 80)
		light.Brightness = 1.5
		light.Range = 22
		light.Shadows = false
		light.Parent = flame
	end

	-- сено
	local hay = block(CFrame.new(center + Vector3.new(-28, BASE_Y + 1, 2)), Vector3.new(4, 2, 3), Color3.fromRGB(220, 195, 90), Enum.Material.Grass, f, "HayBale")
	block(CFrame.new(center + Vector3.new(-28, BASE_Y + 2.8, 2)), Vector3.new(3.5, 1.6, 2.5), Color3.fromRGB(225, 200, 95), Enum.Material.Grass, f, "HayBale2")

	-- маленькая тележка
	local cartPos = center + Vector3.new(-6, BASE_Y, 18)
	local cart = model("Cart", f)
	block(CFrame.new(cartPos + Vector3.new(0, 1.6, 0)), Vector3.new(5, 1.5, 3.5), Color3.fromRGB(130, 85, 50), Enum.Material.Wood, cart, "Body")
	-- колёса
	for _, sx in ipairs({-2.2, 2.2}) do
		for _, sz in ipairs({-2, 2}) do
			local wheel = cylinder(CFrame.new(cartPos + Vector3.new(sz, 0.8, sx)), Vector3.new(0.4, 1.8, 1.8), Color3.fromRGB(90, 60, 35), Enum.Material.Wood, cart, "Wheel")
		end
	end
	-- ручка
	block(CFrame.new(cartPos + Vector3.new(3.5, 1.8, 0)) * CFrame.Angles(0, 0, math.rad(-20)), Vector3.new(3, 0.4, 0.4), Color3.fromRGB(100, 65, 35), Enum.Material.Wood, cart, "Handle")
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 9: ПАРЯЩИЕ ОСТРОВА
---------------------------------------------------------------------
local function makeFloatingIsland(parent, pos, size, topColor, bottomColor)
	local isl = model("FloatingIsland", parent)
	-- верх
	block(CFrame.new(pos), size, topColor or Color3.fromRGB(80, 160, 80), Enum.Material.Grass, isl, "Top")
	-- земля под верхом
	block(CFrame.new(pos - Vector3.new(0, size.Y * 0.8, 0)), Vector3.new(size.X * 0.9, size.Y * 0.8, size.Z * 0.9), Color3.fromRGB(130, 95, 60), Enum.Material.Ground, isl, "Mid")
	-- нижняя скала (конусообразно сужается)
	local bottom = block(
		CFrame.new(pos - Vector3.new(0, size.Y * 1.6, 0)),
		Vector3.new(size.X * 0.55, size.Y * 1.2, size.Z * 0.55),
		bottomColor or Color3.fromRGB(110, 100, 95),
		Enum.Material.Slate,
		isl,
		"Bottom"
	)
	local tip = block(
		CFrame.new(pos - Vector3.new(0, size.Y * 2.4, 0)),
		Vector3.new(size.X * 0.25, size.Y * 1.0, size.Z * 0.25),
		bottomColor or Color3.fromRGB(100, 95, 90),
		Enum.Material.Slate,
		isl,
		"Tip"
	)
	return isl
end

local function buildFloating(center)
	local f = folder("Zone_09_Floating", Map)
	-- базовая платформа (облака/небо-остров)
	buildZonePlatform(center, Color3.fromRGB(140, 200, 235), Enum.Material.SmoothPlastic, f, "SkyBase")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "9. Парящие острова", Color3.fromRGB(170, 230, 255))

	-- облака на базовой платформе (декор по краям)
	for i = 1, 12 do
		local a = (i / 12) * math.pi * 2
		local r = 30 + (i % 2) * 6
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 1.5, math.sin(a) * r)
		local c1 = ball(pos, 6 + (i % 3) * 1.5, Color3.fromRGB(255, 255, 255), Enum.Material.SmoothPlastic, f, "Cloud", 0.15)
		c1.CanCollide = false
		local c2 = ball(pos + Vector3.new(2, -0.5, 1), 4, Color3.fromRGB(255, 255, 255), Enum.Material.SmoothPlastic, f, "Cloud", 0.15)
		c2.CanCollide = false
	end

	-- главный остров (центр, чуть выше базы)
	local mainPos = center + Vector3.new(0, 6, 0)
	makeFloatingIsland(f, mainPos + Vector3.new(0, BASE_Y, 0), Vector3.new(28, 3, 28), Color3.fromRGB(85, 170, 85), Color3.fromRGB(120, 105, 95))
	-- дерево на главном острове
	makeTree(f, mainPos + Vector3.new(-5, BASE_Y + 1.5, -4), Color3.fromRGB(100, 65, 35), Color3.fromRGB(60, 150, 70), 1.1)
	makeTree(f, mainPos + Vector3.new(6, BASE_Y + 1.5, 5), Color3.fromRGB(100, 65, 35), Color3.fromRGB(55, 140, 65), 0.9)
	makeBush(f, mainPos + Vector3.new(0, BASE_Y + 1.5, 8), Color3.fromRGB(60, 150, 70), 1)
	-- цветы на главном
	for i = 1, 6 do
		local a = (i / 6) * math.pi * 2
		makeFlower(f, mainPos + Vector3.new(math.cos(a) * 6, BASE_Y + 1.5, math.sin(a) * 6), Color3.fromRGB(255, 180, 210))
	end

	-- остров 2 (высокий, слева-сзади)
	local isl2Pos = center + Vector3.new(-24, 14, -16)
	makeFloatingIsland(f, isl2Pos + Vector3.new(0, BASE_Y, 0), Vector3.new(18, 2.5, 18), Color3.fromRGB(90, 175, 90), Color3.fromRGB(115, 100, 90))
	makeTree(f, isl2Pos + Vector3.new(0, BASE_Y + 1.25, 0), Color3.fromRGB(100, 65, 35), Color3.fromRGB(70, 160, 80), 1.0)
	makeCrystal(f, isl2Pos + Vector3.new(5, BASE_Y + 1.25, 4), 3, Color3.fromRGB(120, 210, 255), Enum.Material.Neon)

	-- остров 3 (справа)
	local isl3Pos = center + Vector3.new(26, 10, 5)
	makeFloatingIsland(f, isl3Pos + Vector3.new(0, BASE_Y, 0), Vector3.new(16, 2.5, 16), Color3.fromRGB(95, 175, 85), Color3.fromRGB(115, 100, 90))
	makePalm(f, isl3Pos + Vector3.new(-2, BASE_Y + 1.25, -2), 0.8)
	makeBush(f, isl3Pos + Vector3.new(4, BASE_Y + 1.25, 3), Color3.fromRGB(60, 150, 70), 0.9)

	-- остров 4 (впереди справа, маленький)
	local isl4Pos = center + Vector3.new(16, 20, -20)
	makeFloatingIsland(f, isl4Pos + Vector3.new(0, BASE_Y, 0), Vector3.new(14, 2.2, 14), Color3.fromRGB(100, 180, 95), Color3.fromRGB(115, 100, 90))
	-- беседка/флаг
	local flagPole = block(CFrame.new(isl4Pos + Vector3.new(0, BASE_Y + 6, 0)), Vector3.new(0.4, 10, 0.4), Color3.fromRGB(200, 200, 200), Enum.Material.Metal, f, "FlagPole")
	block(CFrame.new(isl4Pos + Vector3.new(1.8, BASE_Y + 9.5, 0)), Vector3.new(3.5, 2.2, 0.15), Color3.fromRGB(120, 200, 255), Enum.Material.Fabric, f, "Flag")

	-- остров 5 (сзади, маленький, с водопадом)
	local isl5Pos = center + Vector3.new(-10, 10, 24)
	makeFloatingIsland(f, isl5Pos + Vector3.new(0, BASE_Y, 0), Vector3.new(16, 2.5, 16), Color3.fromRGB(85, 165, 85), Color3.fromRGB(115, 100, 90))
	-- маленький пруд на острове
	local pondPos = isl5Pos + Vector3.new(0, BASE_Y + 1.4, 0)
	disc(pondPos, 8, 0.4, Color3.fromRGB(90, 180, 230), Enum.Material.Glass, f, "IslandPond", 0.25)
	-- водопад (спадает с края острова на базу)
	local fall = block(
		CFrame.new(isl5Pos + Vector3.new(0, BASE_Y + 5.5, 8)),
		Vector3.new(3.5, 11, 1.2),
		Color3.fromRGB(120, 200, 255),
		Enum.Material.Glass,
		f,
		"Waterfall"
	)
	fall.Transparency = 0.35
	fall.CanCollide = false
	-- брызги внизу
	disc(Vector3.new(isl5Pos.X, BASE_Y + 0.2, isl5Pos.Z + 8), 5, 0.3, Color3.fromRGB(150, 220, 255), Enum.Material.Glass, f, "Splash", 0.4)

	-- мосты
	local function makeBridge(p1, p2, width)
		local mid = (p1 + p2) / 2
		local dir = (p2 - p1)
		local len = dir.Magnitude
		if len < 0.1 then return end
		local cf = CFrame.lookAt(mid, p2)
		local b = block(cf, Vector3.new(width, 0.6, len), Color3.fromRGB(145, 100, 60), Enum.Material.WoodPlanks, f, "Bridge")
		-- перила
		for side = -1, 1, 2 do
			local perp = cf.RightVector * (side * (width/2 - 0.3))
			block(CFrame.lookAt(mid + perp + Vector3.new(0, 1.2, 0), p2 + perp + Vector3.new(0, 1.2, 0)), Vector3.new(0.25, 0.25, len), Color3.fromRGB(120, 80, 45), Enum.Material.Wood, f, "Rail")
			-- столбики
			for t = 0, 1, 0.25 do
				local pp = p1:Lerp(p2, t) + perp
				block(CFrame.new(pp + Vector3.new(0, 0.6, 0)), Vector3.new(0.3, 1.2, 0.3), Color3.fromRGB(120, 80, 45), Enum.Material.Wood, f, "RailPost")
			end
		end
	end

	-- мост от базы к главному острову
	makeBridge(center + Vector3.new(0, BASE_Y + 0.3, -28), mainPos + Vector3.new(0, BASE_Y + 1.8, -12), 5)
	-- мост от главного к острову 2
	makeBridge(mainPos + Vector3.new(-10, BASE_Y + 1.8, -8), isl2Pos + Vector3.new(7, BASE_Y + 1.55, 2), 4)
	-- мост от главного к острову 3
	makeBridge(mainPos + Vector3.new(12, BASE_Y + 1.8, 2), isl3Pos + Vector3.new(-7, BASE_Y + 1.55, 0), 4)
	-- мост от острова 2 к острову 4
	makeBridge(isl2Pos + Vector3.new(7, BASE_Y + 1.55, -4), isl4Pos + Vector3.new(-5, BASE_Y + 1.4, 2), 3.5)
	-- мост от главного к острову 5
	makeBridge(mainPos + Vector3.new(-4, BASE_Y + 1.8, 12), isl5Pos + Vector3.new(2, BASE_Y + 1.55, -6), 4)

	-- парящие кристаллы в воздухе
	for i = 1, 6 do
		local a = (i / 6) * math.pi * 2
		local r = 20
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 10 + (i % 3) * 3, math.sin(a) * r)
		local c = ball(pos, 1.5, Color3.fromRGB(150, 230, 255), Enum.Material.Neon, f, "FloatCrystal", 0.2)
		addLight(f, pos, Color3.fromRGB(150, 230, 255), 0.8, 15)
	end
end

---------------------------------------------------------------------
-- ЛОКАЦИЯ 10: НЕОНОВЫЙ ГОРОД
---------------------------------------------------------------------
local function makeNeonBuilding(parent, pos, size, accentColor)
	local b = model("NeonBuilding", parent)
	-- корпус
	block(CFrame.new(pos + Vector3.new(0, size.Y/2, 0)), size, Color3.fromRGB(35, 35, 45), Enum.Material.Metal, b, "Body")

	-- неоновые рамки по углам
	local edge = 0.4
	local h = size.Y
	local w = size.X
	local d = size.Z
	local corners = {
		Vector3.new(-w/2, h/2, -d/2),
		Vector3.new(w/2, h/2, -d/2),
		Vector3.new(-w/2, h/2, d/2),
		Vector3.new(w/2, h/2, d/2),
	}
	for _, c in ipairs(corners) do
		local strip = block(
			CFrame.new(pos + c),
			Vector3.new(edge, h, edge),
			accentColor,
			Enum.Material.Neon,
			b,
			"NeonEdge"
		)
	end

	-- горизонтальные неоновые полосы
	for _, y in ipairs({h * 0.33, h * 0.66, h - 0.3}) do
		block(CFrame.new(pos + Vector3.new(0, y, -d/2)), Vector3.new(w + 0.1, 0.3, 0.3), accentColor, Enum.Material.Neon, b, "NeonStrip")
		block(CFrame.new(pos + Vector3.new(0, y, d/2)), Vector3.new(w + 0.1, 0.3, 0.3), accentColor, Enum.Material.Neon, b, "NeonStrip")
		block(CFrame.new(pos + Vector3.new(-w/2, y, 0)), Vector3.new(0.3, 0.3, d + 0.1), accentColor, Enum.Material.Neon, b, "NeonStrip")
		block(CFrame.new(pos + Vector3.new(w/2, y, 0)), Vector3.new(0.3, 0.3, d + 0.1), accentColor, Enum.Material.Neon, b, "NeonStrip")
	end

	-- окна
	local rows = math.max(2, math.floor(h / 5))
	local cols = math.max(2, math.floor(w / 4))
	for row = 1, rows do
		for col = 1, cols do
			local wy = 2.5 + (row - 0.5) * ((h - 4) / rows)
			local wx = -w/2 + (col - 0.5) * (w / cols)
			-- передняя сторона
			local win = block(
				CFrame.new(pos + Vector3.new(wx, wy, -d/2 - 0.05)),
				Vector3.new(1.6, 2.2, 0.15),
				Color3.fromRGB(120, 220, 255),
				Enum.Material.Neon,
				b,
				"Window"
			)
			win.Transparency = 0.2
		end
	end
	-- окна на задней стороне тоже
	for row = 1, rows do
		for col = 1, cols do
			local wy = 2.5 + (row - 0.5) * ((h - 4) / rows)
			local wx = -w/2 + (col - 0.5) * (w / cols)
			local win = block(
				CFrame.new(pos + Vector3.new(wx, wy, d/2 + 0.05)),
				Vector3.new(1.6, 2.2, 0.15),
				Color3.fromRGB(120, 220, 255),
				Enum.Material.Neon,
				b,
				"Window"
			)
			win.Transparency = 0.2
		end
	end

	-- крыша
	block(CFrame.new(pos + Vector3.new(0, h + 0.25, 0)), Vector3.new(w + 0.8, 0.5, d + 0.8), Color3.fromRGB(50, 50, 60), Enum.Material.Metal, b, "Roof")
	return b
end

local function buildNeonCity(center)
	local f = folder("Zone_10_NeonCity", Map)
	buildZonePlatform(center, Color3.fromRGB(35, 35, 42), Enum.Material.Asphalt, f, "CityFloor")

	makeSign(f, frontPos(center, ZONE_HALF - 6, BASE_Y), "10. Неоновый город", Color3.fromRGB(255, 80, 200))

	-- неоновые дорожки на полу (сетка)
	local gridColor1 = Color3.fromRGB(255, 0, 170)
	local gridColor2 = Color3.fromRGB(0, 220, 255)
	for i = -3, 3 do
		local x = i * 10
		local col = (i % 2 == 0) and gridColor1 or gridColor2
		local line = block(
			CFrame.new(center + Vector3.new(x, BASE_Y + 0.06, 0)),
			Vector3.new(0.4, 0.05, ZONE_HALF * 2 - 6),
			col,
			Enum.Material.Neon,
			f,
			"GridLine"
		)
		line.CanCollide = false
	end
	for i = -3, 3 do
		local z = i * 10
		local col = (i % 2 == 0) and gridColor2 or gridColor1
		local line = block(
			CFrame.new(center + Vector3.new(0, BASE_Y + 0.06, z)),
			Vector3.new(ZONE_HALF * 2 - 6, 0.05, 0.4),
			col,
			Enum.Material.Neon,
			f,
			"GridLine"
		)
		line.CanCollide = false
	end

	-- здания
	local buildings = {
		{off = Vector3.new(-24, 0, -18), size = Vector3.new(14, 22, 14), color = Color3.fromRGB(255, 0, 170)},
		{off = Vector3.new(22, 0, -20),  size = Vector3.new(12, 30, 12), color = Color3.fromRGB(0, 220, 255)},
		{off = Vector3.new(-22, 0, 20),  size = Vector3.new(16, 16, 12), color = Color3.fromRGB(140, 80, 255)},
		{off = Vector3.new(24, 0, 18),   size = Vector3.new(10, 26, 14), color = Color3.fromRGB(255, 120, 0)},
		{off = Vector3.new(0, 0, -26),   size = Vector3.new(18, 12, 10), color = Color3.fromRGB(0, 255, 170)},
		{off = Vector3.new(-6, 0, 24),   size = Vector3.new(10, 20, 10), color = Color3.fromRGB(255, 60, 120)},
	}
	for _, b in ipairs(buildings) do
		makeNeonBuilding(f, center + b.off + Vector3.new(0, BASE_Y, 0), b.size, b.color)
	end

	-- центральная голограмма
	local holoPos = center + Vector3.new(0, BASE_Y, 0)
	local holoBase = cylinder(
		CFrame.new(holoPos + Vector3.new(0, 0.6, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		Vector3.new(1.2, 8, 8),
		Color3.fromRGB(50, 50, 60),
		Enum.Material.Metal,
		f,
		"HoloBase"
	)
	disc(holoPos + Vector3.new(0, 1.3, 0), 6, 0.3, Color3.fromRGB(0, 220, 255), Enum.Material.Neon, f, "HoloRing")
	-- голограмма (вертикальное кольцо/знак)
	local holo = block(
		CFrame.new(holoPos + Vector3.new(0, 6, 0)),
		Vector3.new(6, 6, 0.3),
		Color3.fromRGB(0, 220, 255),
		Enum.Material.Neon,
		f,
		"Hologram"
	)
	holo.Transparency = 0.4
	holo.CanCollide = false
	local holo2 = block(
		CFrame.new(holoPos + Vector3.new(0, 6, 0)) * CFrame.Angles(0, math.rad(90), 0),
		Vector3.new(6, 6, 0.3),
		Color3.fromRGB(255, 0, 170),
		Enum.Material.Neon,
		f,
		"Hologram2"
	)
	holo2.Transparency = 0.4
	holo2.CanCollide = false
	ball(holoPos + Vector3.new(0, 6, 0), 2.5, Color3.fromRGB(180, 100, 255), Enum.Material.Neon, f, "HoloCore", 0.3)
	addLight(f, holoPos + Vector3.new(0, 6, 0), Color3.fromRGB(160, 100, 255), 2.5, 35)

	-- неоновые арки/ворота (со стороны спавна)
	local dir = towardSpawn(center)
	local right = Vector3.new(-dir.Z, 0, dir.X)
	local gatePos = center + dir * (ZONE_HALF - 5) + Vector3.new(0, BASE_Y, 0)
	for side = -1, 1, 2 do
		local p = gatePos + right * (side * 5)
		block(
			CFrame.new(p + Vector3.new(0, 4, 0), p + Vector3.new(0, 4, 0) + dir),
			Vector3.new(1.2, 8, 1.2),
			Color3.fromRGB(40, 40, 50),
			Enum.Material.Metal,
			f,
			"GatePillar"
		)
		block(
			CFrame.new(p + Vector3.new(0, 4, 0), p + Vector3.new(0, 4, 0) + dir),
			Vector3.new(0.3, 8.2, 0.3),
			Color3.fromRGB(255, 0, 170),
			Enum.Material.Neon,
			f,
			"GateNeon"
		)
	end
	local topP = gatePos + Vector3.new(0, 8.3, 0)
	block(CFrame.new(topP, topP + dir), Vector3.new(11.5, 1, 1.2), Color3.fromRGB(40, 40, 50), Enum.Material.Metal, f, "GateTop")
	block(CFrame.new(topP, topP + dir), Vector3.new(11.6, 0.3, 0.3), Color3.fromRGB(0, 220, 255), Enum.Material.Neon, f, "GateTopNeon")

	-- парящие неоновые кольца
	for i = 1, 3 do
		local ringPos = center + Vector3.new(10 * (i - 2), BASE_Y + 12 + i * 2, 10)
		local ring = part({
			Size = Vector3.new(0.6, 4, 4),
			CFrame = CFrame.new(ringPos) * CFrame.Angles(0, 0, math.rad(90)),
			Color = (i == 2) and Color3.fromRGB(255, 0, 170) or Color3.fromRGB(0, 220, 255),
			Material = Enum.Material.Neon,
			Shape = Enum.PartType.Cylinder,
			Parent = f,
			Name = "NeonRing",
			CanCollide = false,
			Transparency = 0.2,
		})
	end

	-- светящиеся напольные панели
	for i = 1, 8 do
		local a = (i / 8) * math.pi * 2
		local r = 10
		local pos = center + Vector3.new(math.cos(a) * r, BASE_Y + 0.08, math.sin(a) * r)
		local col = (i % 2 == 0) and Color3.fromRGB(255, 0, 170) or Color3.fromRGB(0, 220, 255)
		local pad = block(
			CFrame.new(pos) * CFrame.Angles(0, math.rad(i * 45), 0),
			Vector3.new(3, 0.1, 3),
			col,
			Enum.Material.Neon,
			f,
			"GlowPad"
		)
		pad.CanCollide = false
		pad.Transparency = 0.2
	end

	-- антенны на самом высоком здании
	local tallPos = center + Vector3.new(22, BASE_Y, -20)
	local tallH = 30
	for _, ox in ipairs({-2, 2}) do
		local antenna = block(
			CFrame.new(tallPos + Vector3.new(ox, tallH + 4, 0)),
			Vector3.new(0.25, 8, 0.25),
			Color3.fromRGB(180, 180, 190),
			Enum.Material.Metal,
			f,
			"Antenna"
		)
		local tip = ball(tallPos + Vector3.new(ox, tallH + 8.2, 0), 0.8, Color3.fromRGB(255, 50, 50), Enum.Material.Neon, f, "AntennaLight")
		local l = Instance.new("PointLight")
		l.Color = Color3.fromRGB(255, 60, 60)
		l.Brightness = 1.5
		l.Range = 18
		l.Shadows = false
		l.Parent = tip
	end

	-- маленькие декоративные машины (очень простые)
	local function makeCar(pos, rot, bodyColor)
		local c = model("Car", f)
		local cf = CFrame.new(pos) * CFrame.Angles(0, rot, 0)
		block(cf * CFrame.new(0, 1.2, 0), Vector3.new(5, 1.4, 3), bodyColor, Enum.Material.SmoothPlastic, c, "Body")
		block(cf * CFrame.new(-0.3, 2.1, 0), Vector3.new(2.8, 1.2, 2.6), Color3.fromRGB(150, 220, 255), Enum.Material.Glass, c, "Cabin", 0.3)
		-- колёса
		for _, sx in ipairs({-1.8, 1.8}) do
			for _, sz in ipairs({-1.5, 1.5}) do
				cylinder((cf * CFrame.new(sx, 0.6, sz)) * CFrame.Angles(math.rad(90), 0, 0), Vector3.new(0.6, 1.2, 1.2), Color3.fromRGB(30, 30, 35), Enum.Material.SmoothPlastic, c, "Wheel")
			end
		end
		-- фары
		local head = block(cf * CFrame.new(-2.55, 1.2, 0.9), Vector3.new(0.1, 0.5, 0.8), Color3.fromRGB(255, 255, 200), Enum.Material.Neon, c, "Headlight")
		local head2 = block(cf * CFrame.new(-2.55, 1.2, -0.9), Vector3.new(0.1, 0.5, 0.8), Color3.fromRGB(255, 255, 200), Enum.Material.Neon, c, "Headlight")
		-- задние фонари
		block(cf * CFrame.new(2.55, 1.2, 0.9), Vector3.new(0.1, 0.5, 0.8), Color3.fromRGB(255, 50, 50), Enum.Material.Neon, c, "TailLight")
		block(cf * CFrame.new(2.55, 1.2, -0.9), Vector3.new(0.1, 0.5, 0.8), Color3.fromRGB(255, 50, 50), Enum.Material.Neon, c, "TailLight")
	end

	makeCar(center + Vector3.new(-8, BASE_Y, 10), math.rad(20), Color3.fromRGB(220, 40, 80))
	makeCar(center + Vector3.new(10, BASE_Y, -8), math.rad(-30), Color3.fromRGB(40, 120, 220))
end

---------------------------------------------------------------------
-- СБОРКА КАРТЫ
---------------------------------------------------------------------
local function buildAll()
	buildSpawn()

	local builders = {
		buildForest,
		buildSakura,
		buildDesert,
		buildSnow,
		buildVolcano,
		buildCrystalCave,
		buildBeach,
		buildMedieval,
		buildFloating,
		buildNeonCity,
	}

	for i, def in ipairs(ZONE_DEFS) do
		local center = zoneCenter(i)
		buildPath(i, center)
		local ok, err = pcall(function()
			builders[i](center)
		end)
		if not ok then
			warn("[StarterMineMap] Ошибка при создании локации " .. i .. " (" .. def.name .. "): " .. tostring(err))
		end
	end

	-- Общая информационная табличка у спавна
	local infoPos = Vector3.new(0, BASE_Y, -10)
	local info = block(
		CFrame.new(infoPos + Vector3.new(0, 2.5, 0)),
		Vector3.new(0.8, 5, 0.8),
		Color3.fromRGB(90, 60, 40),
		Enum.Material.Wood,
		spawnFolder,
		"InfoPost"
	)
	local board = block(
		CFrame.new(infoPos + Vector3.new(0, 5.8, 0)),
		Vector3.new(10, 3.5, 0.4),
		Color3.fromRGB(50, 45, 55),
		Enum.Material.SmoothPlastic,
		spawnFolder,
		"InfoBoard"
	)
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.new(0, 420, 0, 140)
	gui.StudsOffset = Vector3.new(0, 0.5, 0)
	gui.AlwaysOnTop = false
	gui.LightInfluence = 0
	gui.Parent = board

	local bg = Instance.new("Frame")
	bg.Size = UDim2.new(1, 0, 1, 0)
	bg.BackgroundColor3 = Color3.fromRGB(30, 30, 35)
	bg.BackgroundTransparency = 0.15
	bg.BorderSizePixel = 0
	bg.Parent = gui
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 12)
	corner.Parent = bg

	local title = Instance.new("TextLabel")
	title.Size = UDim2.new(1, -20, 0.45, 0)
	title.Position = UDim2.new(0, 10, 0, 8)
	title.BackgroundTransparency = 1
	title.TextColor3 = Color3.fromRGB(255, 230, 120)
	title.TextScaled = true
	title.Font = Enum.Font.GothamBold
	title.Text = "StarterMine Map"
	title.Parent = bg

	local subtitle = Instance.new("TextLabel")
	subtitle.Size = UDim2.new(1, -20, 0.45, 0)
	subtitle.Position = UDim2.new(0, 10, 0.5, 0)
	subtitle.BackgroundTransparency = 1
	subtitle.TextColor3 = Color3.fromRGB(220, 220, 230)
	subtitle.TextScaled = true
	subtitle.Font = Enum.Font.Gotham
	subtitle.Text = "Спавн + 10 локаций • Исследуй мир!"
	subtitle.Parent = bg

	print("[StarterMineMap] Карта создана: спавн + " .. #ZONE_DEFS .. " локаций.")
	print("[StarterMineMap] Папка: Workspace.StarterMineMap")
end

buildAll()
