// --- 전역 변수 설정 ---
let player;
let flashlight; 
let keyItem;    
let guards = []; 

let gameState = 'playing'; 
let hasFlashlight = false;
let hasKey = false;
let safeLocked = true; 
const safeCode = '4281'; 
const ROOM_BG_COLOR = 220; // **주변 환경을 밝게 (밝은 회색)**
const HINT_HIDDEN_COLOR = 30; // 힌트를 숨길 때 사용할 색 (배경에 묻히도록)

const ROOM = {
  W: 800, 
  H: 600, 
  SAFE_POS: { x: 100, y: 150 }, 
  ELEVATOR_POS: { x: 700, y: 150 }, 
  EXIT_POS: { x: 700, y: 550 } 
};

// **숨겨진 힌트 위치 및 내용**
const HINT = { 
    text: "암호: " + safeCode, 
    x: 400, 
    y: 300 
};

// --- Player 클래스 (캐릭터) ---
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = 20;
    this.speed = 4;
  }

  // 방향키로 움직이는 로직
  move() {
    if (keyIsDown(LEFT_ARROW)) { this.x -= this.speed; }
    if (keyIsDown(RIGHT_ARROW)) { this.x += this.speed; }
    if (keyIsDown(UP_ARROW)) { this.y -= this.speed; }
    if (keyIsDown(DOWN_ARROW)) { this.y += this.speed; }

    this.x = constrain(this.x, this.size / 2, ROOM.W - this.size / 2);
    this.y = constrain(this.y, this.size / 2, ROOM.H - this.size / 2);
  }

  display() {
    fill(0, 200, 255); 
    ellipse(this.x, this.y, this.size);
  }

  // 충돌 감지
  checkCollision(obj) {
    const d = dist(this.x, this.y, obj.x, obj.y);
    return d < (this.size / 2 + obj.size / 2);
  }
}

// --- Guard 클래스 (정찰 괴물) ---
class Guard {
    constructor(x, y, range, axis) { 
        this.x = x;
        this.y = y;
        this.size = 30;
        this.speed = 2;
        this.range = range;
        this.axis = axis; 
        this.startPos = (axis === 'x') ? x : y;
    }

    move() {
        if (this.axis === 'x') {
            this.x += this.speed;
            if (this.x > this.startPos + this.range || this.x < this.startPos) {
                this.speed *= -1;
            }
        } else { 
            this.y += this.speed;
            if (this.y > this.startPos + this.range || this.y < this.startPos) {
                this.speed *= -1;
            }
        }
    }

    display() {
        fill(255, 0, 0); 
        rect(this.x, this.y, this.size, this.size);
    }
}


// --- Setup: 초기 설정 ---
function setup() {
  createCanvas(ROOM.W, ROOM.H);
  player = new Player(ROOM.W / 2, ROOM.H - 50);
  
  // 아이템 위치 초기화
  flashlight = { x: 50, y: 50, size: 15, visible: true }; 
  keyItem = { x: ROOM.SAFE_POS.x + 50, y: ROOM.SAFE_POS.y + 50, size: 15, visible: false };

  // 정찰 괴물 5마리 생성
  guards = [];
  guards.push(new Guard(100, 300, 200, 'x')); 
  guards.push(new Guard(400, 50, 150, 'y'));  
  guards.push(new Guard(650, 450, 100, 'x')); 
  guards.push(new Guard(150, 450, 100, 'y')); 
  guards.push(new Guard(450, 250, 300, 'x')); 

  // 게임 상태 초기화
  gameState = 'playing';
  hasFlashlight = false;
  hasKey = false;
  safeLocked = true;
}

// --- Draw: 반복 실행 ---
function draw() {
  if (gameState === 'playing') {
    playGame();
  } else if (gameState === 'win') {
    displayMessage("탈출 성공! 🎉", "손전등과 열쇠를 찾고 집을 탈출했습니다!", color(0, 200, 0));
  } else if (gameState === 'gameOver') {
    displayMessage("게임 오버 💀", "정찰 괴물에게 들켜 사망했습니다!", color(200, 0, 0));
  }
}

// --- 게임 진행 로직 ---
function playGame() {
  // 1. **배경 (주위 환경 밝음)**
  background(ROOM_BG_COLOR); 
  
  // 2. 플레이어 움직임
  player.move();
  
  // 3. 환경 및 오브젝트 그리기
  drawRoomElements();
  
  // 4. 아이템 표시 및 획득 처리
  checkItems();
  
  // 5. 괴물 움직임 및 충돌 체크
  for (let guard of guards) {
    guard.move();
    guard.display();
    checkGuardCollision(guard);
  }

  // 6. 플레이어 그리기 (가장 위에 보이도록)
  player.display();
  
  // 7. **숨겨진 힌트 처리 (손전등으로 비춰야 보임)**
  drawHiddenHint(); 
}

// **--- 숨겨진 힌트 처리 (손전등으로 비춰야 보임) ---**
function drawHiddenHint() {
    let lightRadius = 150;
    
    // 힌트가 숨겨진 위치에 배경과 같은 색으로 힌트를 미리 그립니다.
    fill(HINT_HIDDEN_COLOR); 
    textSize(20);
    textAlign(CENTER, CENTER);
    text(HINT.text, HINT.x, HINT.y);
    
    // 손전등이 있다면
    if (hasFlashlight) {
        const hintDist = dist(player.x, player.y, HINT.x, HINT.y);
        
        // 힌트 위치와 플레이어 거리가 충분히 가까울 때 (빛 안에 있을 때)
        if (hintDist < lightRadius) {
            // 힌트만 노란색으로 다시 칠합니다.
            fill(255, 255, 0); 
            text(HINT.text, HINT.x, HINT.y);
        }
    }
}


// --- 방 요소 그리기 ---
function drawRoomElements() {
    // 금고
    fill(100);
    rect(ROOM.SAFE_POS.x, ROOM.SAFE_POS.y, 100, 100);
    fill(0); // 텍스트 색상을 어둡게
    textSize(16);
    text('금고' + (safeLocked ? '(잠김)' : '(열림)'), ROOM.SAFE_POS.x + 10, ROOM.SAFE_POS.y + 50);

    // 엘리베이터 (99층 설정)
    fill(150);
    rect(ROOM.ELEVATOR_POS.x, ROOM.ELEVATOR_POS.y, 100, 200);
    fill(0);
    textSize(20);
    text('99층', ROOM.ELEVATOR_POS.x + 30, ROOM.ELEVATOR_POS.y + 30);
    
    // 출구 문
    fill(100, 50, 0);
    rect(ROOM.EXIT_POS.x, ROOM.EXIT_POS.y, 100, 50);
    fill(0);
    text(hasKey ? '열기 (승리)' : '잠김', ROOM.EXIT_POS.x + 20, ROOM.EXIT_POS.y + 30);

    // 인벤토리/상태 표시
    fill(0);
    textSize(14);
    text(`손전등: ${hasFlashlight ? 'O' : 'X'}`, 10, 20);
    text(`열쇠: ${hasKey ? 'O' : 'X'}`, 10, 40);
}

// --- 아이템 및 퍼즐 로직 ---
function checkItems() {
    // 1. **손전등 획득 (대놓고 나옴)**
    if (flashlight.visible) {
        fill(255, 255, 0);
        ellipse(flashlight.x, flashlight.y, flashlight.size);
        if (player.checkCollision(flashlight)) {
            hasFlashlight = true;
            flashlight.visible = false;
            alert("손전등을 찾았습니다! 이제 숨겨진 힌트를 찾아보세요."); 
        }
    }
    
    // 2. 열쇠 획득 (금고가 열렸을 때)
    if (!safeLocked && keyItem.visible) {
        fill(0, 255, 0);
        rect(keyItem.x, keyItem.y, keyItem.size, keyItem.size / 2);
        if (player.checkCollision(keyItem)) {
            hasKey = true;
            keyItem.visible = false;
            alert("출구 열쇠를 얻었습니다!");
        }
    }
    
    // 3. 금고 상호작용 힌트
    const safeDist = dist(player.x, player.y, ROOM.SAFE_POS.x + 50, ROOM.SAFE_POS.y + 50);
    if (safeDist < 70 && safeLocked) { 
        fill(255, 0, 0);
        textSize(14);
        text(hasFlashlight ? 'F: 암호 입력' : '손전등이 필요함', player.x + 20, player.y - 20);
    }
    
    // 4. 승리 조건 체크
    const exitDist = dist(player.x, player.y, ROOM.EXIT_POS.x + 50, ROOM.EXIT_POS.y + 25);
    if (exitDist < 50 && hasKey) {
        gameState = 'win';
    }
}

// --- 괴물 충돌 로직 ---
function checkGuardCollision(guard) {
    const d = dist(player.x, player.y, guard.x, guard.y);
    if (d < (player.size / 2 + guard.size / 2)) {
        gameState = 'gameOver';
    }
}

// --- 키 입력 이벤트 (상호작용 및 재시작) ---
function keyPressed() {
    if (gameState !== 'playing') {
        setup(); 
    } else if (keyCode === 70) { // F 키: 금고 상호작용
        const safeDist = dist(player.x, player.y, ROOM.SAFE_POS.x + 50, ROOM.SAFE_POS.y + 50);
        if (safeDist < 70 && safeLocked && hasFlashlight) {
            let inputCode = prompt("금고 비밀번호를 입력하세요:");
            if (inputCode === safeCode) {
                safeLocked = false;
                keyItem.visible = true;
                alert("금고가 열리고 열쇠가 나타났습니다!");
            } else {
                alert("비밀번호가 틀렸습니다.");
            }
        }
    }
}

// --- 게임 종료 화면 표시 ---
function displayMessage(title, textContent, color) {
  background(color);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(48);
  text(title, width / 2, height / 2 - 30);
  textSize(24);
  text(textContent, width / 2, height / 2 + 20);
  
  textSize(16);
  text("다시 시작하려면 아무 키나 누르세요.", width / 2, height / 2 + 60);
}