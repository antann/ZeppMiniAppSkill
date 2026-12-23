// Plain JVM module, so the protocol can be tested without a phone:
//   gradle test
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    kotlin("jvm") version "2.2.10"
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

dependencies {
    api("org.nanohttpd:nanohttpd:2.3.1")
    compileOnly("org.json:json:20240303") // Android ships org.json
    testImplementation("org.json:json:20240303")
    testImplementation("junit:junit:4.13.2")
}
