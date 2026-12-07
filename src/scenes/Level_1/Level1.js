const CELL = 24, MAP_X = 20, MAP_Y = 72, MAP_SCALE = 1.5;
const WHITE = '#edf1f7', GOLD = '#f8cf79', GREEN = '#78e0a6',
      RED = '#ff9a96', MUTED = '#aab8c8';

const LABELS = {
    MovableCrate: 'Wooden crate', PressurePlate: 'Pressure plate',
    PlateGate: 'First gate', BrassKey: 'Brass key',
    StorageDoor: 'Archive door', CodeClue: 'Code note',
    CodeClueSecond: 'Faded mark', CodeClueThird: 'Final clue',
    ExitKeypad: 'Exit keypad', CodeGate: 'Exit gate',
    LevelExit: 'Escape exit', InstructionSign: 'Instruction sign'
};

const OBJECT_GIDS = {
    MovableCrate: 93, PressurePlate: 97, PlateGate: 40, BrassKey: 91,
    StorageDoor: 40, CodeClue: 117, CodeClueSecond: 117,
    CodeClueThird: 117, ExitKeypad: 113, CodeGate: 40,
    LevelExit: 130, InstructionSign: 117
};

export class Level1 extends Phaser.Scene {
    constructor() { super('Level1'); }

    preload() {
        this.load.tilemapTiledJSON('escapeLevel1Map', 'assets/Level_1/Level1.tmj');
        this.load.image('escapeLevel1Tiles', 'assets/Level_1/kenney_micro_roguelike_16px.png');
        this.load.spritesheet('escapeLevel1Sprites', 'assets/Level_1/kenney_micro_roguelike_16px.png', {
            frameWidth: 16, frameHeight: 16
        });
    }

    create() {
        this.cameras.main.setBackgroundColor('#111721');
        this.map = this.make.tilemap({ key: 'escapeLevel1Map' });
        const tileset = this.map.addTilesetImage('kenney_micro_roguelike_16px', 'escapeLevel1Tiles');
        this.firstgid = tileset.firstgid;
        this.add.rectangle(428, 360, 824, 584, 0x405064);

        this.layers = {};
        for (const name of ['Floor', 'FloorDetails', 'Walls', 'Furniture', 'Decorations']) {
            this.layers[name] = this.map.createLayer(name, tileset, MAP_X, MAP_Y).setScale(MAP_SCALE);
        }
        for (const name of ['Walls', 'Furniture']) this.layers[name].setCollisionByProperty({ collides: true });

        this.objects = new Map();
        this.items = new Set();
        this.readNotes = new Set();
        this.clues = new Map();
        this.won = false;
        this.moving = false;
        this.nextMove = 0;
        this.modal = null;

        for (const raw of this.map.getObjectLayer('Level1Objects').objects) {
            if (raw.gid) {
                this.makeTileObjectSprite(raw);
                continue;
            }
            const p = Object.fromEntries((raw.properties || []).map(v => [v.name, v.value]));
            const width = raw.width || this.map.tileWidth;
            const height = raw.height || this.map.tileHeight;
            const centerX = raw.x + width / 2;
            const centerY = raw.y + height / 2;
            const obj = {
                name: raw.name, type: raw.type,
                x: Math.floor(centerX / this.map.tileWidth),
                y: Math.floor(centerY / this.map.tileHeight),
                visualX: MAP_X + centerX * MAP_SCALE,
                visualY: MAP_Y + centerY * MAP_SCALE,
                rotation: raw.rotation || 0,
                props: p, gid: raw.gid, open: false, collected: false, sprite: null
            };
            if (obj.type !== 'spawn') obj.sprite = this.makeObjectVisual(obj);
            this.objects.set(obj.name, obj);
        }

        this.crate = this.objects.get('MovableCrate');
        this.plate = this.objects.get('PressurePlate');
        this.crateHome = { x: this.crate.x, y: this.crate.y };
        const spawn = this.objects.get('PlayerSpawn');
        this.player = {
            x: spawn.x, y: spawn.y,
            sprite: this.makeSprite(spawn.x, spawn.y, 6, 10)
        };
        this.placeSprite(this.player.sprite, spawn.x, spawn.y);

        this.markers = this.add.graphics().setDepth(6);
        this.focus = this.add.graphics().setDepth(8);
        this.createHUD();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,R');
        this.input.keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','ENTER','BACKSPACE']);
        this.onKeyDown = e => this.keypadKeyboard(e);
        this.input.keyboard.on('keydown', this.onKeyDown);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
            this.input.keyboard.off('keydown', this.onKeyDown));

        this.showMessage('Welcome! Push the crate onto the pressure plate to open the first gate.');
        this.refreshHUD();
    }

    center(x, y) {
        return { x: MAP_X + (x + 0.5) * CELL, y: MAP_Y + (y + 0.5) * CELL };
    }

    placeSprite(sprite, x, y) {
        const p = this.center(x, y);
        sprite.setPosition(p.x, p.y);
    }

    makeSprite(x, y, gid, depth) {
        const p = this.center(x, y);
        return this.makeSpriteAt(p.x, p.y, gid, depth);
    }

    makeSpriteAt(x, y, gid, depth) {
        return this.add.image(x, y, 'escapeLevel1Sprites', gid - this.firstgid)
            .setScale(MAP_SCALE).setDepth(depth);
    }

    makeTileObjectSprite(raw) {
        const width = raw.width || this.map.tileWidth;
        const height = raw.height || this.map.tileHeight;
        const x = MAP_X + (raw.x + width / 2) * MAP_SCALE;
        const y = MAP_Y + (raw.y - height / 2) * MAP_SCALE;
        return this.makeSpriteAt(x, y, raw.gid, 5).setAngle(raw.rotation || 0);
    }

    makeObjectVisual(obj) {
        const gid = obj.gid || OBJECT_GIDS[obj.name];
        const depth = obj.name === 'MovableCrate' ? 6 : 5;
        if (gid) return this.makeSpriteAt(obj.visualX, obj.visualY, gid, depth).setAngle(obj.rotation);

        const p = { x: obj.visualX, y: obj.visualY };
        const colors = {
            pushable: 0xb77a45, pressure_plate: 0x8d9aa8, gate: 0xd7a94e,
            collectible: 0xf8cf79, locked_door: 0x9b6a43, clue: 0x9bc6e8,
            code_lock: 0x7c9cba, level_exit: 0x78e0a6, sign: 0xd9d2ad
        };
        const color = colors[obj.type] ?? 0x9aa8b8;
        const shape = this.add.rectangle(p.x, p.y, 17, 17, color)
            .setStrokeStyle(2, 0x182330).setDepth(5);
        if (obj.type === 'collectible') {
            shape.setSize(10, 14).setAngle(45);
        } else if (obj.type === 'pressure_plate') {
            shape.setSize(20, 7);
        } else if (obj.type === 'level_exit') {
            shape.setSize(18, 22).setStrokeStyle(2, 0x78e0a6);
        }
        return shape;
    }

    text(x, y, value, size = 18, color = WHITE, width = 370) {
        return this.add.text(x, y, value, {
            fontFamily: 'Arial, sans-serif', fontSize: size, color,
            wordWrap: { width, useAdvancedWrap: true }, lineSpacing: 5
        });
    }

    createHUD() {
        this.hud = this.add.container(0, 3);
        const text = (...args) => {
            const object = this.text(...args);
            this.hud.add(object);
            return object;
        };
        const rule = (x, y, width) => this.hud.add(
            this.add.rectangle(x, y, width, 1, 0x405064)
        );

        text(20, 14, 'ESCAPE INC.  /  LEVEL 01', 25, WHITE, 810).setFontStyle('bold');
        this.hud.add(this.add.rectangle(1058, 360, 404, 576, 0x1d2634).setStrokeStyle(1, 0x405064));
        text(870, 88, 'OBJECTIVE', 14, GOLD).setFontStyle('bold');
        this.objectiveText = text(870, 112, '', 21).setFontStyle('bold');
        this.progressText = text(870, 180, '', 16, MUTED);
        rule(1058, 233, 376);
        text(870, 246, 'INVENTORY', 14, GOLD).setFontStyle('bold');
        this.inventoryText = text(870, 270, '', 17);
        this.journalText = text(870, 302, '', 17, MUTED);
        rule(1058, 407, 376);
        text(870, 420, 'INTERACTION', 14, GOLD).setFontStyle('bold');
        this.nearText = text(870, 444, '', 17, GREEN);
        this.messageText = text(870, 500, '', 18);
        text(870, 622, 'Gold = puzzle object   •   Green = complete', 14, MUTED);
        text(20, 668, 'WASD / Arrows - Move     E - Interact     R - Reset crate', 18, WHITE, 820);
        text(870, 668, 'Level 1 • Learn the escape-room mechanics', 16, MUTED);
    }

    showMessage(message, color = WHITE) {
        this.messageText.setText(message).setColor(color);
    }

    gatesOpen() {
        return ['PlateGate', 'StorageDoor', 'CodeGate'].every(n => this.objects.get(n).open);
    }

    refreshHUD() {
        const plateOpen = this.objects.get('PlateGate').open;
        const archiveOpen = this.objects.get('StorageDoor').open;
        const codeOpen = this.objects.get('CodeGate').open;
        const objective = !plateOpen
            ? '1 / 3   Push the crate onto the pressure plate'
            : !archiveOpen
                ? '2 / 3   Find the brass key and open the archive'
                : !codeOpen
                    ? '3 / 3   Read the clues and unlock the exit'
                    : 'Complete! Interact with the escape exit';
        this.objectiveText.setText(objective);
        this.progressText.setText(
            `Pressure plate ${plateOpen ? '✓' : '○'}\nArchive key ${archiveOpen ? '✓' : '○'}\nExit code ${codeOpen ? '✓' : '○'}`
        );
        this.inventoryText.setText(`Brass key: ${this.items.has('brass_key') ? 'Collected' : 'Not found'}`);
        this.journalText.setText(
            `Code clues: ${[1,2,3].map(n => this.clues.has(n) ? this.clues.get(n) : '?').join('  ')}\n` +
            `Notes read: ${this.readNotes.size}/3`
        );

        this.markers.clear();
        for (const obj of this.objects.values()) {
            if (obj.type === 'spawn' || obj.collected || obj.open) continue;
            const p = this.center(obj.x, obj.y);
            const done = this.readNotes.has(obj.name) ||
                (obj.type === 'pressure_plate' && this.crate.x === obj.x && this.crate.y === obj.y);
            const c = done ? 0x78e0a6 : 0xf8cf79;
            this.markers.lineStyle(1.5, c, 0.9).strokeRoundedRect(p.x - 11, p.y - 11, 22, 22, 3);
        }
        this.refreshFocus();
    }

    label(obj) { return obj.props.displayName || LABELS[obj.name] || obj.name; }

    nearestObject() {
        const priority = { collectible: 0, locked_door: 0, code_lock: 0, clue: 0, level_exit: 0, gate: 1, pushable: 2, pressure_plate: 3, sign: 4 };
        const distance = o => Math.abs(o.x - this.player.x) + Math.abs(o.y - this.player.y);
        return [...this.objects.values()]
            .filter(o => o.type !== 'spawn' && !o.collected && !o.open && distance(o) <= 1)
            .sort((a,b) => distance(a)-distance(b) || (priority[a.type] ?? 9)-(priority[b.type] ?? 9))[0];
    }

    refreshFocus() {
        this.focus.clear();
        const obj = this.nearestObject();
        if (!obj) { this.nearText.setText('Move next to a marked object.'); return; }
        const p = this.center(obj.x, obj.y);
        this.focus.lineStyle(2.5, 0xffffff, 1).strokeRoundedRect(p.x - 12, p.y - 12, 24, 24, 4);
        this.nearText.setText(`${this.label(obj)}\n${obj.type === 'pushable' ? 'Walk into it to push • R resets' : 'E  Interact'}`);
    }

    blocked(x, y) {
        if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return true;
        for (const name of ['Walls', 'Furniture']) {
            if (this.layers[name].getTileAt(x, y)?.collides) return true;
        }
        return [...this.objects.values()].some(o =>
            !o.open && ['gate', 'locked_door'].includes(o.type) && o.x === x && o.y === y
        );
    }

    canPushTo(x, y) {
        return !this.blocked(x, y) &&
            ![...this.objects.values()].some(o =>
                o.x === x && o.y === y && !o.collected && !o.open &&
                !['spawn', 'pressure_plate', 'pushable', 'sign'].includes(o.type)
            );
    }

    moveSprite(entity, x, y) {
        entity.x = x; entity.y = y;
        const p = this.center(x, y);
        this.tweens.add({ targets: entity.sprite, x: p.x, y: p.y, duration: 95, ease: 'Linear' });
    }

    tryMove(dx, dy) {
        if (this.moving || this.modal || this.won) return;
        const x = this.player.x + dx, y = this.player.y + dy;
        if (this.blocked(x, y)) return;
        if (this.crate.x === x && this.crate.y === y) {
            if (!this.canPushTo(x + dx, y + dy)) return;
            this.moveSprite(this.crate, x + dx, y + dy);
            if (this.crate.x === this.plate.x && this.crate.y === this.plate.y &&
                !this.objects.get('PlateGate').open) {
                this.openGate('PlateGate');
                this.showMessage('Pressure plate activated! The first gate is open.', GREEN);
            }
        }
        this.moveSprite(this.player, x, y);
        this.moving = true;
        this.time.delayedCall(100, () => { this.moving = false; this.refreshHUD(); });
    }

    openGate(name) {
        const gate = this.objects.get(name);
        if (!gate || gate.open) return;
        gate.open = true;
        gate.sprite.setVisible(false);
        const p = this.center(gate.x, gate.y);
        const flash = this.add.rectangle(p.x, p.y, CELL, CELL, 0x78e0a6, 0.75).setDepth(7);
        this.tweens.add({ targets: flash, alpha: 0, duration: 550, onComplete: () => flash.destroy() });
    }

    resetCrate() {
        if (this.player.x === this.crateHome.x && this.player.y === this.crateHome.y) {
            this.showMessage('Move away from the crate starting tile before resetting.', RED);
            return;
        }
        this.tweens.killTweensOf(this.crate.sprite);
        this.crate.x = this.crateHome.x; this.crate.y = this.crateHome.y;
        this.placeSprite(this.crate.sprite, this.crate.x, this.crate.y);
        this.showMessage('Crate reset. Any opened gates remain open.');
        this.refreshHUD();
    }

    interact() {
        if (this.modal || this.won) return;
        const obj = this.nearestObject();
        if (!obj) { this.showMessage('Nothing to interact with. Approach a marked object.'); return; }
        const p = obj.props;
        switch (obj.type) {
            case 'collectible':
                this.items.add(p.itemId);
                obj.collected = true; obj.sprite.setVisible(false);
                this.showMessage('Brass key collected. Find the archive door.', GREEN);
                break;
            case 'locked_door':
                if (!this.items.has(p.requiresItem)) {
                    this.showMessage('The archive is locked. Find the brass key first.', RED);
                } else {
                    this.openGate(obj.name);
                    this.showMessage('Archive unlocked. Search for all three code clues.', GREEN);
                }
                break;
            case 'clue':
                this.readNotes.add(obj.name);
                this.clues.set(p.clueIndex ?? this.readNotes.size, p.codeDigit);
                this.showMessage(p.message, GREEN);
                break;
            case 'code_lock':
                if (!this.objects.get(p.opens).open) {
                    if (!this.objects.get('StorageDoor').open) {
                        this.showMessage('Open the archive before using the keypad.', RED);
                    } else if ([1,2,3].some(n => !this.clues.has(n))) {
                        this.showMessage('Find and read all three code clues first.', RED);
                    } else this.openKeypad(obj);
                }
                break;
            case 'level_exit':
                if (this.gatesOpen()) {
                    this.won = true;
                    this.scene.start('LevelTransition');
                    return;
                }
                this.showMessage('The exit is sealed. Complete the three objectives first.', RED);
                break;
            case 'gate':
                this.showMessage('Complete the puzzle associated with this gate.', RED);
                break;
            case 'pushable':
                this.showMessage('Walk into the crate to push it one tile. Press R to reset it.');
                break;
            case 'pressure_plate':
                this.showMessage('Push the wooden crate onto this plate.');
                break;
            case 'sign':
                this.showMessage(p.message || 'Explore the room and interact with marked objects.');
                break;
        }
        this.refreshHUD();
    }

    openKeypad(obj) {
        this.code = '';
        const ui = this.add.container(0, 0).setDepth(30);
        ui.add([
            this.add.rectangle(640, 360, 1280, 720, 0x080b10, 0.82).setInteractive(),
            this.add.rectangle(640, 360, 480, 540, 0x202c3c).setStrokeStyle(2, 0xf8cf79)
        ]);
        const add = (x,y,value,size,color=WHITE) => {
            const t = this.text(x,y,value,size,color,410).setOrigin(0.5);
            ui.add(t); return t;
        };
        add(640,119,'LEVEL 1  /  EXIT KEYPAD',24,GOLD).setFontStyle('bold');
        add(640,153,'Enter the three-digit code',17,MUTED);
        const display = add(640,207,'–  –  –',40).setFontStyle('bold');
        const status = add(640,578,'Use digits, Enter, Backspace or Esc.',16,MUTED);
        const button = (x,y,label,fn,width=100) => {
            const bg = this.add.rectangle(x,y,width,50,0x35475d)
                .setStrokeStyle(1,0x65798e).setInteractive({ useHandCursor: true });
            bg.on('pointerover',()=>bg.setFillStyle(0x526984));
            bg.on('pointerout',()=>bg.setFillStyle(0x35475d));
            bg.on('pointerdown',fn);
            ui.add(bg); add(x,y,label,20);
        };
        for (let n=1;n<=9;n++) button(524+((n-1)%3)*116,268+Math.floor((n-1)/3)*59,
            String(n),()=>this.enterDigit(String(n)));
        button(524,445,'Clear',()=>{this.code='';this.updateCode();});
        button(640,445,'0',()=>this.enterDigit('0'));
        button(756,445,'Delete',()=>{this.code=this.code.slice(0,-1);this.updateCode();});
        button(568,514,'Cancel',()=>this.closeKeypad(),126);
        button(712,514,'Unlock',()=>this.submitCode(),126);
        this.modal = { ui, display, status, obj };
    }

    updateCode() {
        if (this.modal) this.modal.display.setText(this.code.padEnd(3,'–').split('').join('  '));
    }

    enterDigit(digit) {
        if (this.modal && this.code.length < 3) { this.code += digit; this.updateCode(); }
    }

    keypadKeyboard(event) {
        if (!this.modal || event.repeat) return;
        if (/^[0-9]$/.test(event.key)) this.enterDigit(event.key);
        else if (event.key === 'Backspace') { this.code=this.code.slice(0,-1);this.updateCode(); }
        else if (event.key === 'Enter') this.submitCode();
        else if (event.key === 'Escape') this.closeKeypad();
    }

    submitCode() {
        if (!this.modal) return;
        if (this.code.length !== 3) {
            this.modal.status.setText('Enter all three digits first.').setColor(RED);
            return;
        }
        if (this.code !== String(this.modal.obj.props.expectedCode)) {
            this.code = ''; this.updateCode();
            this.modal.status.setText('Incorrect code. Recheck the clues.').setColor(RED);
            return;
        }
        this.openGate(this.modal.obj.props.opens);
        this.closeKeypad();
        this.showMessage('Correct code! The exit gate is open.', GREEN);
        this.refreshHUD();
    }

    closeKeypad() {
        if (!this.modal) return;
        this.modal.ui.destroy(true);
        this.modal = null; this.code = '';
        this.nextMove = this.time.now + 140;
    }

    update(time) {
        if (this.modal || this.won) {
            Phaser.Input.Keyboard.JustDown(this.keys.E);
            Phaser.Input.Keyboard.JustDown(this.keys.R);
            return;
        }
        if (this.moving) return;
        const interact = Phaser.Input.Keyboard.JustDown(this.keys.E);
        const reset = Phaser.Input.Keyboard.JustDown(this.keys.R);
        if (reset) { this.resetCrate(); return; }
        if (interact) { this.interact(); return; }
        if (time < this.nextMove) return;
        const k = this.keys;
        const held = [
            k.W.isDown || k.UP.isDown, k.S.isDown || k.DOWN.isDown,
            k.A.isDown || k.LEFT.isDown, k.D.isDown || k.RIGHT.isDown
        ];
        const direction = [[0,-1],[0,1],[-1,0],[1,0]][held.indexOf(true)];
        if (direction) { this.tryMove(...direction); this.nextMove = time + 125; }
    }
}
