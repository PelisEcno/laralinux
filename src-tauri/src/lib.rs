use serde::{Deserialize, Serialize};
use std::net::TcpStream;
use std::process::Command;
use std::time::Duration;

#[derive(Deserialize, Serialize, Clone)]
pub struct ServiceItem {
    name: String,
    target: String,
    kind: String, // "systemd" o "docker"
    port: u16,
}

#[derive(Serialize)]
pub struct ServiceStatus {
    name: String,
    target: String,
    kind: String,
    port: u16,
    active: bool,
    port_open: bool,
}

fn check_active(kind: &str, target: &str) -> bool {
    if kind == "docker" {
        Command::new("docker")
            .args(["inspect", "-f", "{{.State.Running}}", target])
            .output()
            .map(|o| String::from_utf8_lossy(&o.stdout).trim() == "true")
            .unwrap_or(false)
    } else {
        Command::new("systemctl")
            .args(["is-active", "--quiet", target])
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }
}

fn check_port(port: u16) -> bool {
    if port == 0 {
        return false;
    }
    TcpStream::connect_timeout(
        &format!("127.0.0.1:{}", port).parse().unwrap(),
        Duration::from_millis(120),
    )
    .is_ok()
}

#[tauri::command]
fn get_services_status(services: Vec<ServiceItem>) -> Vec<ServiceStatus> {
    services
        .into_iter()
        .map(|s| ServiceStatus {
            active: check_active(&s.kind, &s.target),
            port_open: check_port(s.port),
            name: s.name,
            target: s.target,
            kind: s.kind,
            port: s.port,
        })
        .collect()
}

#[tauri::command]
fn control_service(action: String, kind: String, target: String) -> Result<(), String> {
    let valid = matches!(action.as_str(), "start" | "stop" | "restart");
    if !valid {
        return Err("Acción inválida".into());
    }

    let output = if kind == "docker" {
        Command::new("docker")
            .args([action.as_str(), target.as_str()])
            .output()
            .map_err(|e| e.to_string())?
    } else {
        Command::new("pkexec")
            .args(["systemctl", action.as_str(), target.as_str()])
            .output()
            .map_err(|e| e.to_string())?
    };

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
fn launch_app(cmd: String) -> Result<(), String> {
    Command::new("sh")
        .args(["-c", &format!("nohup {} >/dev/null 2>&1 &", cmd)])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_services_status,
            control_service,
            launch_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
