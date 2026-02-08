import { io } from "socket.io-client";
import "./style.css";

const socket = io("http://localhost:3000");

let isListening = false;
let mediaRecorder: MediaRecorder | null = null;

const startRecordingButton = document.getElementById("btn-start-audio") as HTMLButtonElement;
const infoParagraph = document.getElementById("info") as HTMLParagraphElement;

async function handleSuccess(stream: MediaStream) {
    mediaRecorder = new MediaRecorder(stream, {
        audioBitsPerSecond: 128000,
        mimeType: "audio/webm; codecs=opus",
    });

    mediaRecorder.ondataavailable = async (event) => {
        if (!isListening || event.data.size === 0) return;

        const buffer = await event.data.arrayBuffer();
        socket.emit("audio-stream", buffer);
    };

    mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
    };

    mediaRecorder.start(3000);
}

function startListening() {
    if (isListening) return;

    isListening = true;
    startRecordingButton.innerText = "Stop Recording";
    infoParagraph.innerText = "Listening... trying to recognise the song";

    navigator.mediaDevices
        .getUserMedia({
            audio: {
                echoCancellation: false,
                autoGainControl: false,
                noiseSuppression: false,
            },
            video: false,
        })
        .then(handleSuccess)
        .catch((err) => {
            console.error(err);
            stopListening();
        });
}

function stopListening() {
    if (!isListening) return;

    isListening = false;
    startRecordingButton.innerText = "Start Recording";

    if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
    }

    mediaRecorder = null;
}

startRecordingButton.addEventListener("click", () => {
    isListening ? stopListening() : startListening();
});

socket.on("best-match", (bestMatch) => {
    infoParagraph.innerText = `Best match: ${bestMatch}`;
    stopListening();
});

socket.on("conversion-error", () => {
    infoParagraph.innerText = "Error recognising audio";
    stopListening();
});
