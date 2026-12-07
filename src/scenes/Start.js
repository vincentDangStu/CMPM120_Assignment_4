export class Start extends Phaser.Scene {
    constructor() { super('Start'); }
    create() {
        this.cameras.main.setBackgroundColor('#111721');
        this.add.rectangle(640,360,810,490,0x1d2634).setStrokeStyle(2,0xf8cf79);
        const text = (y,value,size,color) => this.add.text(640,y,value,{fontFamily:'Arial, sans-serif',fontSize:size,color,align:'center'}).setOrigin(0.5);
        text(183,'ESCAPE INC.',62,'#f8cf79').setFontStyle('bold');
        text(251,'LEVEL 2',24,'#edf1f7');
        text(330,'Search for clues. Unlock the gates. Escape the vault.',22,'#edf1f7');
        text(379,'WASD / Arrow keys: Move and push\nE: Interact     R: Reset crate',20,'#aab8c8').setLineSpacing(10);
        const start = () => this.scene.start('Level2');
        text(488,'Press ENTER to start',25,'#78e0a6').setInteractive({useHandCursor:true}).on('pointerdown',start);
        this.input.keyboard.once('keydown-ENTER',start);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off('keydown-ENTER',start));
    }
}
