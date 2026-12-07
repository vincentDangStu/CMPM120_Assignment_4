CMPM-120 Project 4 Design Note

Game Title: Escape Inc.
Members: Vincent Dang, Tianyunran Huang

Escape Inc. is a single-player, top-down puzzle and escape room game developed using Phaser. Players explore rooms, collect keys, discover hidden clues, and solve puzzles to unlock the final exit. The player can move using WASD or the arrow keys, press E to interact with objects. There is no time limit, and incorrect puzzle attempts can be retried.

Self-Evaluation (Detailed rubric in the 4A design document)：

Puzzle System (3/3): The game checks puzzle solutions, provides feedback for incorrect attempts, and unlocks doors when the correct conditions are met.

Level Progression (2/2): Level includes a functional exit and victory screen.

Object Interactive (2/2): Players can interact with nearby objects by pressing E. Interactive objects provide instructions, clues, and feedback that help players understand the puzzles.

Level 1 Individual-Vincent Dang (3/3): I designed the Level 1 tilemap and implemented player movement, world borders, object interactions with players and other objects, puzzle mechanics, provided 'juice' to transitions and adjusted puzzle difficulty.

Level 2 Individual-Tianyunran Huang (3/3): I designed the Level 2 tilemap and implemented player movement, collision detection, object interactions, puzzle mechanics, and the user interface. All required puzzles are solvable and allow the player to unlock the final exit.


Features to Notice
In level 1, players must push a crate onto a pressure plate, collect the brass key, and discover three numerical clues to unlock the combination door. The correct combination is 314.The interface displays objectives, collected clues, and interaction feedback throughout the level.

In level 2, players must push a crate onto a pressure plate, collect the brass key, and discover three numerical clues to unlock the combination door. The correct combination is 427. In the final room, players must activate the relics in the order of STONE, EMERALD, and FLAME. Completing this sequence unlocks the final gate, allowing players to interact with the exit and reach the victory screen. The interface displays objectives, collected clues, and interaction feedback throughout the level.



Asset Credits
Level was created using Phaser and Tiled. Its visual assets are from Kenney's Micro Roguelike asset pack under the CC0 license. The user interface is rendered using Phaser.