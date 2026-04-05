#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include <Wire.h>
#include "DHT.h"
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

/* WIFI */
#define WIFI_SSID "OnePlus11R-5g"
#define WIFI_PASSWORD "12345678"

/* Firebase */
#define API_KEY "AIzaSyDRY_IUiKkbsXnXBh7qvZoXO8WJWfFATrQ"
#define DATABASE_URL "https://drug-transport-kit-default-rtdb.firebaseio.com/"

/* MPU6050 */
#define MPU_ADDR 0x68
int16_t AccX, AccY, AccZ;

/* DHT */
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

/* Reed Switch */
// 🔥 FIXED PIN (IMPORTANT)
#define REED_PIN 25  

/* OLED */
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_SDA 21
#define OLED_SCL 22

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

/* Firebase */
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

void setup() {
  Serial.begin(115200);

  /* I2C FIRST (important for OLED) */
  Wire.begin(OLED_SDA, OLED_SCL);

  /* OLED INIT (same as your working code) */
  if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("OLED Failed");
  }

  display.clearDisplay();
  display.display();

  /* WiFi */
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected");

  /* Firebase */
  config.api_key = API_KEY;
  config.database_url = DATABASE_URL;
  Firebase.signUp(&config, &auth, "", "");
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  /* MPU6050 Wake */
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0);
  Wire.endTransmission(true);

  /* DHT */
  dht.begin();

  /* Reed */
  pinMode(REED_PIN, INPUT_PULLUP);

  Serial.println("System Ready");
}

void loop() {

  /* -------- MPU6050 -------- */
  float A = 0;
  int jerk = 0;

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  if (Wire.endTransmission(false) == 0) {
    Wire.requestFrom(MPU_ADDR, 6, true);

    if (Wire.available() == 6) {
      AccX = Wire.read() << 8 | Wire.read();
      AccY = Wire.read() << 8 | Wire.read();
      AccZ = Wire.read() << 8 | Wire.read();

      A = sqrt(AccX * AccX + AccY * AccY + AccZ * AccZ);
      jerk = (A > 20000) ? 1 : 0;
    }
  }

  /* -------- DHT -------- */
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  if (isnan(temp)) temp = -1;
  if (isnan(hum)) hum = -1;

  /* -------- Reed -------- */
  int reedState = digitalRead(REED_PIN);
  int box_open = (reedState == HIGH) ? 1 : 0;

  long timestamp = millis() / 1000;

  /* -------- Firebase -------- */
  Firebase.RTDB.setFloat(&fbdo, "/devices/container_1/live/temperature", temp);
  Firebase.RTDB.setFloat(&fbdo, "/devices/container_1/live/humidity", hum);
  Firebase.RTDB.setFloat(&fbdo, "/devices/container_1/live/acceleration", A);
  Firebase.RTDB.setInt(&fbdo, "/devices/container_1/live/jerk", jerk);
  Firebase.RTDB.setInt(&fbdo, "/devices/container_1/live/box_open", box_open);
  Firebase.RTDB.setInt(&fbdo, "/devices/container_1/live/timestamp", timestamp);

  FirebaseJson json;
  json.set("temperature", temp);
  json.set("humidity", hum);
  json.set("acceleration", A);
  json.set("jerk", jerk);
  json.set("box_open", box_open);
  json.set("timestamp", timestamp);

  Firebase.RTDB.pushJSON(&fbdo, "/devices/container_1/history", &json);

  /* -------- OLED DISPLAY -------- */
  display.clearDisplay();

  display.setTextColor(SSD1306_WHITE);   // 🔥 IMPORTANT FIX
  display.setTextSize(1);
  display.setCursor(0,0);

  display.print("Temp: "); display.println(temp);
  display.print("Hum: "); display.println(hum);
  display.print("Jerk: "); display.println(jerk);
  display.print("Box: "); display.println(box_open ? "Open" : "Closed");

  display.display();

  delay(3000);
}