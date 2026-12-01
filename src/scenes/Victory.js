export class Victory extends Phaser.Scene {
    constructor() { super('Victory'); }
    create() {
        this.cameras.main.setBackgroundColor('#111721');
        this.add.rectangle(640,360,780,420,0x1d2634).setStrokeStyle(2,0x78e0a6);
        const text = (y,value,size,color) => this.add.text(640,y,value,{fontFamily:'Arial, sans-serif',fontSize:size,color,align:'center'}).setOrigin(0.5);
        text(228,'ESCAPE INC.',24,'#f8cf79');
        text(306,'YOU ESCAPED!',64,'#78e0a6').setFontStyle('bold');
        text(387,'The archive vault is unlocked.',26,'#edf1f7');
        text(430,'Level 2 complete',20,'#aab8c8');
        const back = () => this.scene.start('Start');
        text(510,'ENTER  /  Return to title',21,'#f8cf79').setInteractive({useHandCursor:true}).on('pointerdown',back);
        this.input.keyboard.once('keydown-ENTER',back);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off('keydown-ENTER',back));
    }
}
