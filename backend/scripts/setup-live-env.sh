#!/usr/bin/env bash
# ==============================================================================
# Tokenomics Copilot — M1 Interactive Production .env Setup Wizard
# Memandu konfigurasi backend/.env ke mode LIVE secara aman & tervalidasi.
# Jalankan: bash backend/scripts/setup-live-env.sh
# ==============================================================================
set -euo pipefail

# --- Paths ---
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$BACKEND_DIR/.." && pwd)"
BACKEND_ENV="$BACKEND_DIR/.env"
ROOT_ENV="$REPO_ROOT/.env"

# --- ANSI Colors ---
if [[ -t 1 ]]; then
  BOLD="\033[1m"
  DIM="\033[2m"
  RED="\033[0;31m"
  GREEN="\033[0;32m"
  YELLOW="\033[0;33m"
  CYAN="\033[0;36m"
  RESET="\033[0m"
else
  BOLD="" DIM="" RED="" GREEN="" YELLOW="" CYAN="" RESET=""
fi

# --- Helpers ---
info()    { printf "${CYAN}ℹ %s${RESET}\n" "$*"; }
ok()      { printf "${GREEN}✔ %s${RESET}\n" "$*"; }
warn()    { printf "${YELLOW}⚠ %s${RESET}\n" "$*"; }
err()     { printf "${RED}✖ %s${RESET}\n" "$*"; }
step()    { printf "\n${BOLD}${CYAN}[%s/6] %s${RESET}\n" "$1" "$2"; }

read_env_val() {
  local file="$1"
  local key="$2"
  [[ -f "$file" ]] || return 0
  local line
  line="$(grep -E "^[[:space:]]*${key}=" "$file" | tail -n 1 || true)"
  [[ -n "$line" ]] || return 0
  local val="${line#*=}"
  val="$(printf '%s' "$val" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  # Strip matching surrounding quotes
  if [[ "$val" == \"*\" && "$val" == *\" ]]; then
    val="${val:1:${#val}-2}"
  elif [[ "$val" == \'*\' && "$val" == *\' ]]; then
    val="${val:1:${#val}-2}"
  fi
  printf '%s' "$val"
}

get_existing() {
  local key="$1"
  local fallback="${2:-}"
  local v
  v="$(read_env_val "$BACKEND_ENV" "$key")"
  if [[ -z "$v" ]]; then
    v="$(read_env_val "$ROOT_ENV" "$key")"
  fi
  if [[ -z "$v" ]]; then
    printf '%s' "$fallback"
  else
    printf '%s' "$v"
  fi
}

mask_secret() {
  local s="$1"
  local len="${#s}"
  if [[ "$len" -eq 0 ]]; then
    printf "(kosong)"
  elif [[ "$len" -le 8 ]]; then
    printf "****"
  else
    printf "%s...%s" "${s:0:4}" "${s: -4}"
  fi
}

strip_trailing_slashes() {
  printf '%s' "$1" | sed -E 's#/+$##'
}

is_valid_http_url() {
  [[ "$1" =~ ^https?://[^[:space:]]+$ ]]
}

is_valid_evm_address() {
  [[ "$1" =~ ^0x[0-9a-fA-F]{40}$ ]]
}

is_compromised_hardhat_address() {
  local lower="${1,,}"
  case "$lower" in
    0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266|\
    0x70997970c51812dc3a010c7d01b50e0d17dc79c8|\
    0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc|\
    0x90f79bf6eb2c4f870365e785982e1f101e93b906|\
    0x15d34aaf54267db7d7c367839aaf71a00a2c6a65)
      return 0 ;;
    *)
      return 1 ;;
  esac
}

is_valid_gnfd_name() {
  [[ "$1" =~ ^[a-zA-Z0-9_-]+$ ]]
}

probe_rpc_chain_id() {
  local url="$1"
  local expected_hex="$2"
  local label="$3"

  if ! command -v curl >/dev/null 2>&1; then
    warn "curl tidak ditemukan; skip live probe RPC $label."
    return 0
  fi

  info "Cek koneksi RPC $label ($url)..."
  local resp
  resp="$(curl -fsS --max-time 8 -X POST "$url" \
    -H "Content-Type: application/json" \
    -d '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}' 2>/dev/null || true)"

  if [[ -z "$resp" ]]; then
    warn "Gagal menghubungi RPC $label (timeout / koneksi error)."
    return 1
  fi

  local got_hex
  got_hex="$(printf '%s' "$resp" | sed -nE 's/.*"result"[[:space:]]*:[[:space:]]*"(0x[0-9a-fA-F]+)".*/\1/p' | tr '[:upper:]' '[:lower:]')"
  local exp_lower
  exp_lower="$(printf '%s' "$expected_hex" | tr '[:upper:]' '[:lower:]')"

  if [[ "$got_hex" == "$exp_lower" ]]; then
    ok "RPC $label hidup & chainId cocok ($got_hex)."
    return 0
  else
    warn "RPC $label merespons chainId='${got_hex:-unknown}' (seharusnya $exp_lower)."
    return 1
  fi
}

prompt_secret() {
  local prompt_label="$1"
  local existing="$2"
  local required="${3:-true}"
  local out_var="$4"

  while true; do
    if [[ -n "$existing" ]]; then
      printf "  %s ${DIM}[Enter = pertahankan %s]${RESET}: " "$prompt_label" "$(mask_secret "$existing")"
    else
      printf "  %s: " "$prompt_label"
    fi
    local input=""
    read -rs input
    printf "\n"
    input="$(printf '%s' "$input" | tr -d '\r')"

    if [[ -z "$input" ]]; then
      if [[ -n "$existing" ]]; then
        printf -v "$out_var" '%s' "$existing"
        return 0
      elif [[ "$required" == "false" ]]; then
        printf -v "$out_var" '%s' ""
        return 0
      else
        err "Wajib diisi (tidak boleh kosong)."
      fi
    else
      printf -v "$out_var" '%s' "$input"
      return 0
    fi
  done
}

prompt_value() {
  local prompt_label="$1"
  local default_val="$2"
  local out_var="$3"

  printf "  %s ${DIM}[%s]${RESET}: " "$prompt_label" "$default_val"
  local input=""
  read -r input
  input="$(printf '%s' "$input" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [[ -z "$input" ]]; then
    printf -v "$out_var" '%s' "$default_val"
  else
    printf -v "$out_var" '%s' "$input"
  fi
}

# --- Banner ---
printf "\n${BOLD}══════════════════════════════════════════════════════════════${RESET}\n"
printf "${BOLD}  🚀 TOKENOMICS COPILOT — M1 LIVE .ENV WIZARD (BACKEND)${RESET}\n"
printf "${BOLD}══════════════════════════════════════════════════════════════${RESET}\n"
printf "${DIM}  Target file : %s${RESET}\n" "$BACKEND_ENV"
printf "${DIM}  Tip         : Tekan Enter pada prompt untuk pakai nilai default/eksisting.${RESET}\n"

# Load existing values (backend/.env first, fallback root .env)
CUR_GEMINI_KEY="$(get_existing "GEMINI_API_KEY" "")"
CUR_LLM_MODEL="$(get_existing "LLM_MODEL" "gemini-2.5-flash")"
CUR_BSCSCAN_KEY="$(get_existing "BSCSCAN_API_KEY" "")"
CUR_BSC_RPC="$(get_existing "BSC_RPC_URL" "https://bsc-dataseed.binance.org")"
CUR_OPBNB_RPC="$(get_existing "OPBNB_RPC_URL" "https://opbnb-mainnet-rpc.bnbchain.org")"
CUR_CORS_ORIGINS="$(get_existing "CORS_ORIGINS" "")"
CUR_GF_BUCKET="$(get_existing "GREENFIELD_BUCKET" "tokenomics-reports")"
CUR_GF_GROUP="$(get_existing "GREENFIELD_GROUP_NAME" "$(get_existing "GREENFIELD_GROUP_ID" "vip-reports")")"
CUR_VAULT="$(get_existing "PROTOCOL_VAULT_ADDRESS" "")"
if is_compromised_hardhat_address "$CUR_VAULT"; then
  CUR_VAULT=""
fi
CUR_PORT="$(get_existing "PORT" "3000")"

# ==============================================================================
# STEP 1: Gemini AI API Key & Model
# ==============================================================================
step 1 "Konfigurasi Gemini AI (API Key & Model)"
info "Ambil key di https://aistudio.google.com/apikey (input disembunyikan)."
prompt_secret "GEMINI_API_KEY" "$CUR_GEMINI_KEY" "true" NEW_GEMINI_KEY
prompt_value  "LLM_MODEL" "$CUR_LLM_MODEL" NEW_LLM_MODEL
ok "Gemini AI siap (model: $NEW_LLM_MODEL)."

# ==============================================================================
# STEP 2: BscScan API Key
# ==============================================================================
step 2 "Konfigurasi BscScan API Key (Holder Concentration)"
info "Opsional tapi sangat disarankan untuk sinyal Top-10 Holder (https://bscscan.com/myapikey)."
prompt_secret "BSCSCAN_API_KEY (Enter untuk skip/pertahankan)" "$CUR_BSCSCAN_KEY" "false" NEW_BSCSCAN_KEY
if [[ -z "$NEW_BSCSCAN_KEY" ]]; then
  warn "BSCSCAN_API_KEY kosong — audit tetap jalan, tapi skor holder concentration akan fallback."
else
  ok "BSCSCAN_API_KEY terset ($(mask_secret "$NEW_BSCSCAN_KEY"))."
fi

# ==============================================================================
# STEP 3: RPC BSC Mainnet (56) & opBNB Mainnet (204)
# ==============================================================================
step 3 "Konfigurasi RPC Primary (BSC Mainnet & opBNB Mainnet)"
info "Disarankan pakai RPC dedicated (Alchemy/QuickNode/Ankr/NodeReal) agar bebas rate-limit."
info "Fallback public RPC tetap aktif otomatis di backend/utils.ts & backend/verification.ts."

while true; do
  prompt_value "BSC_RPC_URL (Chain ID 56)" "$CUR_BSC_RPC" NEW_BSC_RPC
  NEW_BSC_RPC="$(strip_trailing_slashes "$NEW_BSC_RPC")"
  if ! is_valid_http_url "$NEW_BSC_RPC"; then
    err "URL tidak valid (harus diawali http:// atau https://)."
    continue
  fi
  if probe_rpc_chain_id "$NEW_BSC_RPC" "0x38" "BSC Mainnet"; then
    break
  fi
  printf "  Tetap pakai URL ini? [y/N]: "
  read -r keep_bsc
  [[ "${keep_bsc,,}" == "y" ]] && break
done

while true; do
  prompt_value "OPBNB_RPC_URL (Chain ID 204)" "$CUR_OPBNB_RPC" NEW_OPBNB_RPC
  NEW_OPBNB_RPC="$(strip_trailing_slashes "$NEW_OPBNB_RPC")"
  if ! is_valid_http_url "$NEW_OPBNB_RPC"; then
    err "URL tidak valid (harus diawali http:// atau https://)."
    continue
  fi
  if probe_rpc_chain_id "$NEW_OPBNB_RPC" "0xcc" "opBNB Mainnet"; then
    break
  fi
  printf "  Tetap pakai URL ini? [y/N]: "
  read -r keep_opbnb
  [[ "${keep_opbnb,,}" == "y" ]] && break
done

# ==============================================================================
# STEP 4: CORS Production Origins
# ==============================================================================
step 4 "Konfigurasi Domain CORS Production"
info "Masukkan origin frontend production (pisahkan dengan koma jika lebih dari satu)."
info "Contoh: https://tokenomics-copilot.vercel.app"
info "JANGAN pakai wildcard '*' dan JANGAN pakai slash '/' di akhir URL."

while true; do
  default_cors="${CUR_CORS_ORIGINS:-https://tokenomics-copilot.vercel.app}"
  prompt_value "CORS_ORIGINS" "$default_cors" raw_cors

  if [[ "$raw_cors" == *"*"* ]]; then
    err "Wildcard '*' dilarang di mode production! Masukkan domain spesifik."
    continue
  fi

  IFS=',' read -r -a origins_arr <<< "$raw_cors"
  cleaned_origins=()
  all_valid=true
  has_non_https=false

  for item in "${origins_arr[@]}"; do
    trimmed="$(printf '%s' "$item" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
    trimmed="$(strip_trailing_slashes "$trimmed")"
    [[ -z "$trimmed" ]] && continue
    if ! is_valid_http_url "$trimmed"; then
      err "Origin tidak valid: '$trimmed' (harus pakai https:// atau http://)."
      all_valid=false
      break
    fi
    if [[ "$trimmed" != https://* ]]; then
      has_non_https=true
    fi
    cleaned_origins+=("$trimmed")
  done

  if [[ "$all_valid" != true || "${#cleaned_origins[@]}" -eq 0 ]]; then
    err "Minimal 1 origin CORS yang valid wajib diisi."
    continue
  fi

  NEW_CORS_ORIGINS="$(IFS=','; echo "${cleaned_origins[*]}")"
  if [[ "$has_non_https" == true ]]; then
    warn "Ada origin non-HTTPS ($NEW_CORS_ORIGINS). Untuk live production, pastikan pakai https://."
  fi
  ok "CORS_ORIGINS terset: $NEW_CORS_ORIGINS"
  break
done

# ==============================================================================
# STEP 5: BNB Greenfield Live Mode (MOCK_GREENFIELD=false)
# ==============================================================================
step 5 "Konfigurasi BNB Greenfield (Mode LIVE: MOCK_GREENFIELD=false)"
printf "  Aktifkan BNB Greenfield LIVE (MOCK_GREENFIELD=false)? ${DIM}[Y/n]${RESET}: "
read -r gf_live_ans
gf_live_ans="$(printf '%s' "$gf_live_ans" | tr -d '\r')"

if [[ "${gf_live_ans,,}" == "n" ]]; then
  NEW_MOCK_GREENFIELD="true"
  warn "MOCK_GREENFIELD=true (mode simulasi mock — belum upload real ke Greenfield)."
else
  NEW_MOCK_GREENFIELD="false"
  ok "MOCK_GREENFIELD=false (mode LIVE aktif)."
  if command -v gnfd-cmd >/dev/null 2>&1; then
    ok "Binary 'gnfd-cmd' terdeteksi di: $(command -v gnfd-cmd)"
  else
    warn "Binary 'gnfd-cmd' BELUM ditemukan di PATH mesin ini!"
    warn "Pastikan 'gnfd-cmd' terinstall & terkonfigurasi wallet/keystore di server production."
  fi
fi

while true; do
  prompt_value "GREENFIELD_BUCKET" "$CUR_GF_BUCKET" NEW_GF_BUCKET
  if is_valid_gnfd_name "$NEW_GF_BUCKET"; then
    break
  fi
  err "Nama bucket hanya boleh huruf, angka, '-' atau '_'."
done

while true; do
  prompt_value "GREENFIELD_GROUP_ID" "$CUR_GF_GROUP" NEW_GF_GROUP
  if is_valid_gnfd_name "$NEW_GF_GROUP"; then
    break
  fi
  err "Nama group hanya boleh huruf, angka, '-' atau '_'."
done

# ==============================================================================
# STEP 6: Protocol Vault & Port
# ==============================================================================
step 6 "Konfigurasi Protocol Vault Escrow & Port Server"
info "Masukkan alamat wallet treasury atau kontrak TokenomicsAuditEscrow milikmu."
while true; do
  if [[ -n "$CUR_VAULT" ]]; then
    prompt_value "PROTOCOL_VAULT_ADDRESS" "$CUR_VAULT" NEW_VAULT
  else
    printf "  PROTOCOL_VAULT_ADDRESS (0x...): "
    read -r NEW_VAULT
    NEW_VAULT="$(printf '%s' "$NEW_VAULT" | tr -d '\r' | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  fi
  if ! is_valid_evm_address "$NEW_VAULT"; then
    err "Alamat EVM tidak valid (harus 0x + 40 karakter hex)."
    continue
  fi
  if [[ "$NEW_MOCK_GREENFIELD" == "false" ]] && is_compromised_hardhat_address "$NEW_VAULT"; then
    err "DILARANG pakai akun publik Hardhat/Anvil ($NEW_VAULT) di mode LIVE! Private key-nya publik."
    continue
  fi
  break
done

while true; do
  prompt_value "PORT" "$CUR_PORT" NEW_PORT
  if [[ "$NEW_PORT" =~ ^[0-9]+$ ]] && (( NEW_PORT >= 1 && NEW_PORT <= 65535 )); then
    break
  fi
  err "PORT harus angka 1–65535."
done

# ==============================================================================
# REVIEW & WRITE
# ==============================================================================
printf "\n${BOLD}══════════════════════════════════════════════════════════════${RESET}\n"
printf "${BOLD}  📋 RINGKASAN KONFIGURASI LIVE (SECRET DISAMARKAN)${RESET}\n"
printf "${BOLD}══════════════════════════════════════════════════════════════${RESET}\n"
printf "  GEMINI_API_KEY         : %s\n" "$(mask_secret "$NEW_GEMINI_KEY")"
printf "  LLM_MODEL              : %s\n" "$NEW_LLM_MODEL"
printf "  BSCSCAN_API_KEY        : %s\n" "$(mask_secret "$NEW_BSCSCAN_KEY")"
printf "  BSC_RPC_URL            : %s\n" "$NEW_BSC_RPC"
printf "  OPBNB_RPC_URL          : %s\n" "$NEW_OPBNB_RPC"
printf "  CORS_ORIGINS           : %s\n" "$NEW_CORS_ORIGINS"
printf "  MOCK_GREENFIELD        : %s\n" "$NEW_MOCK_GREENFIELD"
printf "  GREENFIELD_BUCKET      : %s\n" "$NEW_GF_BUCKET"
printf "  GREENFIELD_GROUP_ID    : %s\n" "$NEW_GF_GROUP"
printf "  PROTOCOL_VAULT_ADDRESS : %s\n" "$NEW_VAULT"
printf "  PORT                   : %s\n" "$NEW_PORT"
printf "${BOLD}══════════════════════════════════════════════════════════════${RESET}\n\n"

printf "Simpan konfigurasi ke %s? [y/N]: " "$BACKEND_ENV"
read -r confirm_save
confirm_save="$(printf '%s' "$confirm_save" | tr -d '\r')"

if [[ "${confirm_save,,}" != "y" ]]; then
  warn "Dibatalkan. Tidak ada file .env yang diubah."
  exit 0
fi

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
write_env_file() {
  local target="$1"
  if [[ -f "$target" ]]; then
    cp "$target" "${target}.bak.${TIMESTAMP}"
    ok "Backup dibuat: ${target}.bak.${TIMESTAMP}"
  fi
  local tmp_file="${target}.tmp.$$"
  umask 077
  {
    printf '# Generated by M1 Live .env Wizard on %s\n' "$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
    printf '# WARNING: Jangan pernah commit file .env ini ke Git!\n\n'
    printf '# --- AI Engine ---\n'
    printf 'GEMINI_API_KEY=%s\n' "$NEW_GEMINI_KEY"
    printf 'LLM_MODEL=%s\n\n' "$NEW_LLM_MODEL"
    printf '# --- On-Chain Analytics ---\n'
    printf 'BSCSCAN_API_KEY=%s\n\n' "$NEW_BSCSCAN_KEY"
    printf '# --- RPC Endpoints (Primary; public fallbacks auto-appended) ---\n'
    printf 'BSC_RPC_URL=%s\n' "$NEW_BSC_RPC"
    printf 'OPBNB_RPC_URL=%s\n\n' "$NEW_OPBNB_RPC"
    printf '# --- CORS Production Origins ---\n'
    printf 'CORS_ORIGINS=%s\n\n' "$NEW_CORS_ORIGINS"
    printf '# --- BNB Greenfield ---\n'
    printf 'MOCK_GREENFIELD=%s\n' "$NEW_MOCK_GREENFIELD"
    printf 'GREENFIELD_BUCKET=%s\n' "$NEW_GF_BUCKET"
    printf 'GREENFIELD_GROUP_NAME=%s\n' "$NEW_GF_GROUP"
    printf 'GREENFIELD_GROUP_ID=%s\n\n' "$NEW_GF_GROUP"
    printf '# --- Payment Escrow & Server ---\n'
    printf 'PROTOCOL_VAULT_ADDRESS=%s\n' "$NEW_VAULT"
    printf 'PORT=%s\n' "$NEW_PORT"
  } > "$tmp_file"
  chmod 600 "$tmp_file" 2>/dev/null || true
  mv "$tmp_file" "$target"
  ok "Tersimpan: $target"
}

write_env_file "$BACKEND_ENV"

# Hindari drift karena Bun otomatis membaca root .env saat dijalankan dari repo root (`bun run server`)
if [[ -f "$ROOT_ENV" ]]; then
  printf "\n"
  warn "Terdeteksi file root .env juga ada di: $ROOT_ENV"
  info "Karena 'bun run server' berjalan dari root repo, Bun membaca root .env lebih dulu."
  printf "Sinkronkan %s agar identik dengan backend/.env? ${DIM}[Y/n]${RESET}: " "$ROOT_ENV"
  read -r sync_root
  sync_root="$(printf '%s' "$sync_root" | tr -d '\r')"
  if [[ "${sync_root,,}" != "n" ]]; then
    write_env_file "$ROOT_ENV"
  else
    warn "Root .env tidak disinkronkan — pastikan tidak menimpa variabel di backend/.env saat start."
  fi
fi

# Verifikasi parsing config via Bun (jika tersedia)
if command -v bun >/dev/null 2>&1; then
  printf "\n"
  info "Verifikasi pembacaan config oleh backend/env.ts..."
  (
    cd "$REPO_ROOT"
    bun -e '
      import { getCorsOrigins, getBscRpcUrls, getOpBnbRpcUrls, isMockGreenfield, getGreenfieldConfig, getProtocolVaultAddress } from "./backend/env.ts";
      console.log("  CORS Origins :", getCorsOrigins().join(", "));
      console.log("  BSC Primary  :", getBscRpcUrls()[0]);
      console.log("  opBNB Primary:", getOpBnbRpcUrls()[0]);
      console.log("  Greenfield   :", isMockGreenfield() ? "MOCK" : "LIVE", getGreenfieldConfig());
      console.log("  Vault        :", getProtocolVaultAddress());
    '
  )
  ok "Verifikasi backend/env.ts lulus!"
fi

printf "\n${GREEN}${BOLD}🎉 M1 SELESAI! Langkah berikutnya (M2):${RESET}\n"
printf "  1. Typecheck : ${CYAN}cd %s && npx tsc --noEmit${RESET}\n" "$REPO_ROOT"
printf "  2. Unit Test : ${CYAN}cd %s && bun test${RESET}\n" "$REPO_ROOT"
printf "  3. Run API   : ${CYAN}cd %s && bun run server${RESET}\n\n" "$REPO_ROOT"
