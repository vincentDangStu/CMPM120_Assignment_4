import { Controls } from '../Controls.js';

export class Level_1 extends Phaser.Scene {
    constructor() {
        super({ key: 'Level_1' });
    }
    preload() {
        this.load.tilemapTiledJSON('level1map', 'assets/Level_1/level_1.tmj');
        this.load.image('level1tiles', 'assets/Level_1/colored_tilemap_packed.png');
        this.load.spritesheet('level1sprites', 'assets/Level_1/colored_tilemap_packed.png', {
            frameWidth: 8, frameHeight: 8
        });
    }
    create() {
        this.controls = new Controls(this);

        this.map = this.make.tilemap({key: 'level1map'});
        const tileset = this.map.addTilesetImage('colored_tilemap_packed', 'level1tiles');
        this.background = this.map.createLayer('Background', tileset).setDepth(-1);
        this.walls = this.map.createLayer('Walls', tileset).setDepth(1);
        this.walls.setCollisionByProperty({ collides: true });
        this.physics.add.collider(this.player, this.walls);
        this.player = this.physics.add.sprite(100, 100, 'level1sprites');
        
        this.playerSpeed = 4;

        this.cameras.main.startFollow(this.player);
        this.cameras.main.setZoom(10);
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels, this.map.heightInPixels);
        this.physics.add.collider(this.player, this.background);
    }
    update() {
        // Update player controls here
        if (this.controls.getLeft()) this.player.x -= this.playerSpeed;
        if (this.controls.getRight()) this.player.x += this.playerSpeed;
        if (this.controls.getUp()) this.player.y -= this.playerSpeed;
        if (this.controls.getDown()) this.player.y += this.playerSpeed;
    }
}