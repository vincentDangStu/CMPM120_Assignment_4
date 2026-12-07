export class LevelTransition extends Phaser.Scene {
    constructor() { super('LevelTransition'); }

    create() {
        this.cameras.main.setBackgroundColor('#111721');
        this.add.rectangle(640, 360, 810, 490, 0x1d2634).setStrokeStyle(2, 0xf8cf79);
        const text = (y, value, size, color) => this.add.text(640, y, value, {
            fontFamily: 'Arial, sans-serif', fontSize: size, color, align: 'center'
        }).setOrigin(0.5);

        text(183, 'ESCAPE INC.', 52, '#f8cf79').setFontStyle('bold');
        text(270, 'LEVEL 1 COMPLETE', 30, '#78e0a6').setFontStyle('bold');
        text(330, 'The first chamber is clear. A deeper vault awaits.', 22, '#edf1f7');
        text(379, 'Search for new clues and solve the vault’s puzzles.', 20, '#aab8c8');

        const continueToLevel2 = () => this.scene.start('Level2');
        text(488, 'Press ENTER to continue', 25, '#78e0a6')
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', continueToLevel2);
        this.input.keyboard.once('keydown-ENTER', continueToLevel2);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
            this.input.keyboard.off('keydown-ENTER', continueToLevel2));
    }
}
