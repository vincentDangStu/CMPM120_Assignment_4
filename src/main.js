import { Start } from './scenes/Start.js';
import { Level2 } from './scenes/Level2.js';
import { Victory } from './scenes/Victory.js';
import { Level1 } from './scenes/Level_1/Level1.js';
import { LevelTransition } from './scenes/LevelTransition.js';

const config = {
    type: Phaser.AUTO,
    title: 'Escape Inc.',
    description: '',
    parent: 'game-container',
    width: 1280,
    height: 720,
    backgroundColor: '#000000',
    physics: {
        default: 'arcade',
    },
    pixelArt: true,
    scene: [
         Start, Level1, LevelTransition, Level2, Victory
    ],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
}

new Phaser.Game(config);
            