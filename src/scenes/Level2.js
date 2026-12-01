const CELL = 24, MAP_X = 20, MAP_Y = 72;
const WHITE = '#edf1f7', GOLD = '#f8cf79', GREEN = '#78e0a6', RED = '#ff9a96', MUTED = '#aab8c8';
const LABELS = { MovableCrate: 'Movable crate', PressurePlate: 'Pressure plate', PlateGate: 'Pressure gate', StorageDoor: 'Archive door', ClueA: 'Sun inscription', ClueB: 'Moon chart', ClueC: 'Star plaque', ExitKeypad: 'Gate 2 keypad', CodeGate: 'Gate 2', LevelExit: 'Escape exit', InstructionSign: 'Instruction sign', StorageSign: 'Archive sign', FinishSign: 'Exit sign', CodeOrderNote: 'Code order note', FinalRiddle: 'Relic inscription', FinalGate: 'Final seal' };

export class Level2 extends Phaser.Scene {
    constructor() { super('Level2'); }

    preload() {
        this.load.tilemapTiledJSON('escapeLevel2Map', 'assets/Level2.tmj');
        this.load.image('escapeLevel2Tiles', 'assets/kenney_micro_roguelike_16px.png');
        this.load.spritesheet('escapeLevel2Sprites', 'assets/kenney_micro_roguelike_16px.png', { frameWidth: 16, frameHeight: 16 });
    }

    create() {
        this.cameras.main.setBackgroundColor('#111721');
        this.map = this.make.tilemap({ key: 'escapeLevel2Map' });
        const tileset = this.map.addTilesetImage('kenney_micro_roguelike', 'escapeLevel2Tiles');
        this.firstgid = tileset.firstgid;
        this.add.rectangle(428, 360, 824, 584, 0x405064);
        this.layers = {};
        for (const name of ['Floor', 'FloorDetails', 'Walls', 'Furniture', 'Decorations']) {
            this.layers[name] = this.map.createLayer(name, tileset, MAP_X, MAP_Y).setScale(1.5);
        }
        for (const name of ['Walls', 'Furniture']) this.layers[name].setCollisionByProperty({ collides: true });
        this.objects = new Map();
        this.items = new Set();
        this.clues = new Map();
        this.readNotes = new Set();
        this.sequence = [];
        this.sequenceSolved = false;
        this.won = false;
        this.moving = false;
        this.nextMove = 0;
        this.modal = null;
        for (const raw of this.map.getObjectLayer('Level2Objects').objects) {
            const props = Object.fromEntries((raw.properties || []).map(p => [p.name, p.value]));
            const obj = { name: raw.name, type: raw.type, x: props.tileX, y: props.tileY, props, open: false, collected: false };
            if (raw.gid) obj.sprite = this.makeSprite(obj.x, obj.y, raw.gid, 5);
            this.objects.set(obj.name, obj);
        }
        this.crate = this.objects.get('MovableCrate');
        this.plate = this.objects.get('PressurePlate');
        this.crateHome = { x: this.crate.x, y: this.crate.y };
        const spawn = this.objects.get('PlayerSpawn');
        this.player = { x: spawn.x, y: spawn.y, sprite: this.makeSprite(spawn.x, spawn.y, 6, 10) };
        this.markers = this.add.graphics().setDepth(6);
        this.focus = this.add.graphics().setDepth(8);
        this.createHUD();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,R');
        this.input.keyboard.addCapture(['UP','DOWN','LEFT','RIGHT','ENTER','BACKSPACE']);
        this.onKeyDown = event => this.keypadKeyboard(event);
        this.input.keyboard.on('keydown', this.onKeyDown);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown', this.onKeyDown));
        this.showMessage('Explore the first room. Push the crate onto the pressure plate and look for a key.');
        this.refreshHUD();
    }

    center(x, y) { return { x: MAP_X + (x + 0.5) * CELL, y: MAP_Y + (y + 0.5) * CELL }; }
    makeSprite(x, y, gid, depth) {
        const pos = this.center(x, y);
        return this.add.image(pos.x, pos.y, 'escapeLevel2Sprites', gid - this.firstgid).setScale(1.5).setDepth(depth);
    }
    text(x, y, value, size = 18, color = WHITE, width = 370) {
        return this.add.text(x, y, value, { fontFamily: 'Arial, sans-serif', fontSize: size, color, wordWrap: { width, useAdvancedWrap: true }, lineSpacing: 5 });
    }
    createHUD() {
        this.text(20, 14, 'ESCAPE INC.  /  LEVEL 02', 25, WHITE, 810).setFontStyle('bold');
        this.add.rectangle(1058, 360, 404, 576, 0x1d2634).setStrokeStyle(1, 0x405064);
        this.text(870, 88, 'OBJECTIVE', 14, GOLD).setFontStyle('bold');
        this.objectiveText = this.text(870, 112, '', 21).setFontStyle('bold');
        this.progressText = this.text(870, 180, '', 16, MUTED);
        this.add.rectangle(1058, 233, 376, 1, 0x405064);
        this.text(870, 246, 'INVENTORY', 14, GOLD).setFontStyle('bold');
        this.inventoryText = this.text(870, 270, '', 17);
        this.journalText = this.text(870, 302, '', 17, MUTED);
        this.add.rectangle(1058, 407, 376, 1, 0x405064);
        this.text(870, 420, 'INTERACTION', 14, GOLD).setFontStyle('bold');
        this.nearText = this.text(870, 444, '', 17, GREEN);
        this.messageText = this.text(870, 500, '', 18);
        this.text(870, 622, 'Gold = puzzle object   •   Green = done', 14, MUTED);
        this.text(20, 668, 'WASD / Arrow - Move & push     E-Interact     R-Reset crate', 18, WHITE, 820);
        this.text(870, 668, 'This Level designed by RyanH, map created with Tiled, UI & Code created with Phaser', 17, MUTED);
    }
    showMessage(message, color = WHITE) { this.messageText.setText(message).setColor(color); }
    refreshHUD() {
        const gates = ['PlateGate', 'StorageDoor', 'CodeGate', 'FinalGate'].map(n => this.objects.get(n).open);
        const objective = !gates[0] ? '1 / 4   Move the crate onto the pressure plate' : !gates[1] ? '2 / 4   Find the brass key and open the archive' : !gates[2] ? '3 / 4   Discover the symbol code and open Gate 2' : !gates[3] ? '4 / 4   Read the inscription and activate the relics' : '4 / 4   Seal broken! Interact with the exit';
        this.objectiveText.setText(objective);
        this.progressText.setText(`Crate ${gates[0] ? '✓' : '○'}    Key ${gates[1] ? '✓' : '○'}    Code ${gates[2] ? '✓' : '○'}    Seal ${gates[3] ? '✓' : '○'}`);
        this.inventoryText.setText(`Brass key: ${this.items.has('brass_key') ? 'Collected' : 'Not found'}`);
        const digits = ['SUN','MOON','STAR'].map(s => `${s}: ${this.clues.get(s) ?? '?'}`).join('   ');
        const order = this.readNotes.has('CodeOrderNote') ? 'SUN → MOON → STAR' : 'Not found';
        const sequence = this.sequenceSolved ? 'Complete' : `${this.sequence.length}/3`;
        this.journalText.setText(`${digits}\nOrder note: ${order}\nRelics: ${sequence}${this.readNotes.has('FinalRiddle') ? '  •  Inscription read' : ''}`);
        this.markers.clear();
        for (const obj of this.objects.values()) {
            if (obj.type === 'spawn' || obj.collected || obj.open) continue;
            const p = this.center(obj.x, obj.y);
            const done = this.readNotes.has(obj.name) || (obj.type === 'sequence_switch' && this.sequence.includes(obj.props.symbol)) || (obj.type === 'pressure_plate' && this.crate.x === obj.x && this.crate.y === obj.y) || (obj.type === 'code_lock' && gates[2]);
            const color = done ? 0x78e0a6 : 0xf8cf79;
            this.markers.lineStyle(1.5, color, 0.85).strokeRoundedRect(p.x - 11, p.y - 11, 22, 22, 3);
            this.markers.fillStyle(color, 1).fillCircle(p.x + 9, p.y - 9, 2.5);
        }
        this.refreshFocus();
    }
    label(obj) { return obj.props.displayName || LABELS[obj.name] || obj.name; }
    nearestObject() {
        const priority = { collectible: 0, locked_door: 0, code_lock: 0, clue: 0, sequence_switch: 0, level_exit: 0, gate: 1, pushable: 2, pressure_plate: 3 };
        const distance = o => Math.abs(o.x - this.player.x) + Math.abs(o.y - this.player.y);
        return [...this.objects.values()].filter(o => o.type !== 'spawn' && !o.collected && !o.open && distance(o) <= 1).sort((a,b) => distance(a) - distance(b) || priority[a.type] - priority[b.type])[0];
    }
    refreshFocus() {
        this.focus.clear();
        const obj = this.nearestObject();
        if (!obj) { this.nearText.setText('Move next to a gold-marked object.'); return; }
        const p = this.center(obj.x, obj.y);
        this.focus.lineStyle(2.5, 0xffffff, 1).strokeRoundedRect(p.x - 12, p.y - 12, 24, 24, 4);
        this.nearText.setText(`${this.label(obj)}\n${obj.type === 'pushable' ? 'Walk into it to push  •  R reset' : 'E  Interact'}`);
    }
    blocked(x, y) {
        if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return true;
        for (const name of ['Walls','Furniture']) if (this.layers[name].getTileAt(x,y)?.collides) return true;
        return [...this.objects.values()].some(o => !o.open && ['gate','locked_door'].includes(o.type) && o.x === x && o.y === y);
    }
    canPushTo(x, y) {
        return !this.blocked(x,y) && ![...this.objects.values()].some(o => o.x === x && o.y === y && !o.collected && !o.open && !['spawn','pressure_plate','pushable'].includes(o.type));
    }
    moveSprite(entity, x, y) {
        entity.x = x; entity.y = y;
        const p = this.center(x,y);
        this.tweens.add({ targets: entity.sprite, x: p.x, y: p.y, duration: 95, ease: 'Linear' });
    }
    tryMove(dx, dy) {
        if (this.moving || this.modal || this.won) return false;
        const x = this.player.x + dx, y = this.player.y + dy;
        if (this.blocked(x,y)) return false;
        if (this.crate.x === x && this.crate.y === y) {
            if (!this.canPushTo(x + dx,y + dy)) return false;
            this.moveSprite(this.crate,x + dx,y + dy);
            if (this.crate.x === this.plate.x && this.crate.y === this.plate.y && !this.objects.get('PlateGate').open) {
                this.openGate(this.plate.props.activates);
                this.showMessage('Pressure plate activated! The first gate is now permanently open.', GREEN);
            }
        }
        if (dx) this.player.sprite.setFlipX(dx < 0);
        this.moveSprite(this.player,x,y);
        this.moving = true;
        this.time.delayedCall(100, () => { this.moving = false; this.refreshHUD(); });
        return true;
    }
    openGate(name) {
        const gate = this.objects.get(name);
        if (!gate || gate.open) return;
        gate.open = true;
        gate.sprite.setVisible(false);
        const p = this.center(gate.x,gate.y);
        const flash = this.add.rectangle(p.x,p.y,CELL,CELL,0x78e0a6,0.75).setDepth(7);
        this.tweens.add({ targets: flash, alpha: 0, duration: 550, onComplete: () => flash.destroy() });
    }
    resetCrate() {
        if (this.player.x === this.crateHome.x && this.player.y === this.crateHome.y) {
            this.showMessage('Step away from the original crate position before resetting.', RED); return;
        }
        this.tweens.killTweensOf(this.crate.sprite);
        this.crate.x = this.crateHome.x; this.crate.y = this.crateHome.y;
        const p = this.center(this.crate.x,this.crate.y);
        this.crate.sprite.setPosition(p.x,p.y);
        this.showMessage('Crate returned to its starting position. Open gates stay unlocked.');
        this.refreshHUD();
    }
    interact() {
        if (this.modal || this.won) return;
        const obj = this.nearestObject();
        if (!obj) { this.showMessage('Nothing to interact with here. Approach a marked object.'); return; }
        const p = obj.props;
        switch (obj.type) {
            case 'collectible':
                this.items.add(p.itemId); obj.collected = true; obj.sprite.setVisible(false);
                this.showMessage(`${p.displayName} collected. It can open the archive door.`,GREEN); break;
            case 'locked_door':
                if (!this.items.has(p.requiresItem)) this.showMessage('The archive is locked. Find the brass key first.',RED);
                else {
                    if (p.consumeItem) this.items.delete(p.requiresItem);
                    this.openGate(obj.name); this.showMessage('Archive unlocked. Search inside for clues and the code order note.',GREEN);
                } break;
            case 'clue': {
                const required = p.requiresDoor || p.requiredDoor;
                if (required && !this.objects.get(required)?.open) { this.showMessage('Unlock the archive before reading this clue.',RED); break; }
                this.readNotes.add(obj.name);
                if (p.clueSymbol) this.clues.set(p.clueSymbol,p.codeDigit);
                this.showMessage(p.message); break;
            }
            case 'code_lock':
                if (this.objects.get(p.opens).open) this.showMessage('Gate 2 is already unlocked.',GREEN);
                else if (!this.objects.get('StorageDoor').open) this.showMessage('Open the locked archive before using the keypad.',RED);
                else this.openKeypad(obj);
                break;
            case 'sequence_switch': this.activateRelic(obj); break;
            case 'level_exit':
                if (this.objects.get('CodeGate').open && this.objects.get('FinalGate').open && this.sequenceSolved) {
                    this.won = true; this.scene.start('Victory', { level: 2 }); return;
                }
                this.showMessage(p.blockedMessage,RED); break;
            case 'gate': this.showMessage(obj.name === 'PlateGate' ? 'Activate the pressure plate to open this gate.' : obj.name === 'CodeGate' ? 'Use the keypad to unlock Gate 2.' : 'Activate the relics in the correct order.',RED); break;
            case 'pushable': this.showMessage('Walk into the crate to push it one tile. Press R if it gets stuck.'); break;
            case 'pressure_plate': this.showMessage('Only the crate can activate this pressure plate.'); break;
        }
        this.refreshHUD();
    }
    activateRelic(obj) {
        if (!this.objects.get('CodeGate').open) { this.showMessage('Open Gate 2 first.',RED); return; }
        if (this.sequenceSolved) { this.showMessage('The final seal is already broken.',GREEN); return; }
        const expected = this.objects.get('FinalGate').props.requiredSequence.split(',').map(s => s.trim());
        if (obj.props.symbol !== expected[this.sequence.length]) {
            this.sequence = []; this.showMessage('Incorrect relic order. The sequence has reset. Try again from the first relic.',RED); return;
        }
        this.sequence.push(obj.props.symbol);
        if (this.sequence.length === expected.length) {
            this.sequenceSolved = true; this.openGate('FinalGate');
            this.showMessage('Final seal broken! Go to the exit and press E to escape.',GREEN);
        } else this.showMessage(`${this.label(obj)} activated. ${this.sequence.length}/${expected.length} relics.`,GREEN);
    }
    openKeypad(obj) {
        this.code = '';
        const ui = this.add.container(0,0).setDepth(30);
        ui.add([this.add.rectangle(640,360,1280,720,0x080b10,0.82).setInteractive(), this.add.rectangle(640,360,480,540,0x202c3c).setStrokeStyle(2,0xf8cf79)]);
        const add = (x,y,value,size,color=WHITE) => { const t = this.text(x,y,value,size,color,410).setOrigin(0.5); ui.add(t); return t; };
        add(640,119,'GATE 2  /  KEYPAD',24,GOLD).setFontStyle('bold');
        add(640,153,'Enter the three-digit code',17,MUTED);
        const display = add(640,207,'–  –  –',40).setFontStyle('bold');
        const status = add(640,578,'Use digits, Enter, Backspace or Esc.',16,MUTED);
        const button = (x,y,label,fn,width=100) => {
            const bg = this.add.rectangle(x,y,width,50,0x35475d).setStrokeStyle(1,0x65798e).setInteractive({useHandCursor:true});
            bg.on('pointerover',()=>bg.setFillStyle(0x526984)); bg.on('pointerout',()=>bg.setFillStyle(0x35475d)); bg.on('pointerdown',fn);
            ui.add(bg); add(x,y,label,20);
        };
        for (let n=1;n<=9;n++) button(524+((n-1)%3)*116,268+Math.floor((n-1)/3)*59,String(n),()=>this.enterDigit(String(n)));
        button(524,445,'Clear',()=>{this.code='';this.updateCode();}); button(640,445,'0',()=>this.enterDigit('0'));
        button(756,445,'Delete',()=>{this.code=this.code.slice(0,-1);this.updateCode();});
        button(568,514,'Cancel',()=>this.closeKeypad(),126); button(712,514,'Unlock',()=>this.submitCode(),126);
        this.modal = { ui, display, status, obj };
    }
    updateCode() { if (this.modal) this.modal.display.setText(this.code.padEnd(3,'–').split('').join('  ')); }
    enterDigit(digit) { if (this.modal && this.code.length < 3) { this.code += digit; this.updateCode(); } }
    keypadKeyboard(event) {
        if (!this.modal || event.repeat) return;
        if (/^[0-9]$/.test(event.key)) this.enterDigit(event.key);
        else if (event.key === 'Backspace') { this.code = this.code.slice(0,-1); this.updateCode(); }
        else if (event.key === 'Enter') this.submitCode();
        else if (event.key === 'Escape') this.closeKeypad();
    }
    submitCode() {
        if (!this.modal) return;
        if (this.code.length !== 3) { this.modal.status.setText('Enter all three digits first.').setColor(RED); return; }
        if (this.code !== String(this.modal.obj.props.expectedCode)) {
            this.code = ''; this.updateCode(); this.modal.status.setText('Incorrect code. Check the clues and try again.').setColor(RED);
            this.showMessage('Incorrect code. The keypad allows unlimited attempts.',RED); return;
        }
        this.openGate(this.modal.obj.props.opens); this.closeKeypad();
        this.showMessage('Correct code! Gate 2 is open. Explore the vault.',GREEN); this.refreshHUD();
    }
    closeKeypad() {
        if (!this.modal) return;
        this.modal.ui.destroy(true); this.modal = null; this.code = ''; this.nextMove = this.time.now + 140;
    }
    update(time) {
        if (this.modal || this.won) {
            Phaser.Input.Keyboard.JustDown(this.keys.E);
            Phaser.Input.Keyboard.JustDown(this.keys.R);
            return;
        }
        if (this.moving) return;
        const interact = Phaser.Input.Keyboard.JustDown(this.keys.E), reset = Phaser.Input.Keyboard.JustDown(this.keys.R);
        if (reset) { this.resetCrate(); return; }
        if (interact) { this.interact(); return; }
        if (time < this.nextMove) return;
        const k = this.keys;
        const held = [k.W.isDown || k.UP.isDown,k.S.isDown || k.DOWN.isDown,k.A.isDown || k.LEFT.isDown,k.D.isDown || k.RIGHT.isDown];
        const direction = [[0,-1],[0,1],[-1,0],[1,0]][held.indexOf(true)];
        if (direction) { this.tryMove(...direction); this.nextMove = time + 125; }
    }
}
