const CELL = 24, MAP_X = 20, MAP_Y = 72;
export class Level_1 extends Phaser.Scene {
    constructor() {
        super({ key: 'Level_1' });
    }
    preload() {
        this.load.tilemapTiledJSON('level1map', 'assets/Level_1/Level1.tmj');
        this.load.image('level1tiles', 'assets/Level_1/colored_tilemap_packed.png');
        this.load.spritesheet('level1sprites', 'assets/Level_1/colored_tilemap_packed.png', {
            frameWidth: 8, frameHeight: 8
        });
    }
    create() {
        this.map = this.make.tilemap({key: 'level1map'});
        const tileset = this.map.addTilesetImage('colored_tilemap_packed', 'level1tiles');
        this.background = this.map.createLayer('Background', tileset).setDepth(-1);
        this.walls = this.map.createLayer('Walls', tileset).setDepth(1);
        this.walls.setCollisionByProperty({ collides: true });
        this.objects = this.map.getObjectLayer('Level1Objects');
        
        const spawn = this.map.findObject('Level1Objects', (obj) => obj.name === 'PlayerSpawn');
        this.player = { x: spawn.x, y: spawn.y, sprite: this.makeSprite(spawn.x, spawn.y, 4, 10) };
        this.physics.add.collider(this.player, this.walls);
        
        this.playerSpeed = 4;

        this.cameras.main.x = this.map.widthInPixels / 2;
        this.cameras.main.y = this.map.heightInPixels / 2;
        this.cameras.main.setZoom(6);
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.physics.add.collider(this.player, this.background);
        
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasdKeys = this.input.keyboard.addKeys('W,A,S,D');

    }
    center(x, y) { return { x: MAP_X + (x + 0.5) * CELL, y: MAP_Y + (y + 0.5) * CELL }; }
    makeSprite(x, y, gid, depth) {
        const pos = this.center(x, y);
        return this.add.image(pos.x, pos.y, 'level1Sprites', gid - this.firstgid).setScale(1.5).setDepth(depth);
    }
    // tryMove(dx, dy) {
    //     if (this.moving || this.modal || this.won) return false;
    //     const x = this.player.x + dx, y = this.player.y + dy;
    //     if (this.blocked(x,y)) return false;
    //     if (this.crate.x === x && this.crate.y === y) {
    //         if (!this.canPushTo(x + dx,y + dy)) return false;
    //         this.moveSprite(this.crate,x + dx,y + dy);
    //         if (this.crate.x === this.plate.x && this.crate.y === this.plate.y && !this.objects.get('PlateGate').open) {
    //             this.openGate(this.plate.props.activates);
    //             this.showMessage('Pressure plate activated! The first gate is now permanently open.', GREEN);
    //         }
    //     }
    //     if (dx) this.player.sprite.setFlipX(dx < 0);
    //     this.moveSprite(this.player,x,y);
    //     this.moving = true;
    //     this.time.delayedCall(100, () => { this.moving = false; this.refreshHUD(); });
    //     return true;
    // }

    update(time) {
        if (this.cursors.left.isDown || this.wasdKeys.A.isDown) this.player.x -= this.playerSpeed;
        else if (this.cursors.right.isDown || this.wasdKeys.D.isDown) this.player.x += this.playerSpeed;
        if (this.cursors.up.isDown || this.wasdKeys.W.isDown) this.player.y -= this.playerSpeed;
        else if (this.cursors.down.isDown || this.wasdKeys.S.isDown) this.player.y += this.playerSpeed;

        // if (this.modal || this.won) {
        //     Phaser.Input.Keyboard.JustDown(this.keys.E);
        //     Phaser.Input.Keyboard.JustDown(this.keys.R);
        //     return;
        // }
        // if (this.moving) return;
        // const interact = Phaser.Input.Keyboard.JustDown(this.keys.E), reset = Phaser.Input.Keyboard.JustDown(this.keys.R);
        // if (reset) { this.resetCrate(); return; }
        // if (interact) { this.interact(); return; }
        // if (time < this.nextMove) return;
        // const k = this.keys;
        // const held = [k.W.isDown || k.UP.isDown,k.S.isDown || k.DOWN.isDown,k.A.isDown || k.LEFT.isDown,k.D.isDown || k.RIGHT.isDown];
        // const direction = [[0,-1],[0,1],[-1,0],[1,0]][held.indexOf(true)];
        // if (direction) { this.tryMove(...direction); this.nextMove = time + 125; }
    }
}