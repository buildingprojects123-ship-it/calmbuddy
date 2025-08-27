"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const steps = [
	{
		key: "name",
		question: "What's your name?",
		input: true,
		placeholder: "Enter your name",
	},
	{
		key: "age",
		question: "How old are you?",
		range: true,
		min: 12,
		max: 80,
		placeholder: "Select your age",
	},
	{
		key: "goal",
		question: "What's your main goal with CalmBuddy?",
		options: [
			{ value: "stress", label: "Reduce stress" },
			{ value: "focus", label: "Improve focus" },
			{ value: "mood", label: "Boost mood" },
			{ value: "other", label: "Other" },
		],
	},
	{
		key: "checkin",
		question: "Would you like daily mood check-ins?",
		options: [
			{ value: "yes", label: "Yes, keep me consistent" },
			{ value: "no", label: "No, I'll do it myself" },
		],
	},
	{
		key: "mode",
		question: "How would you like to interact with CalmBuddy?",
		options: [
			{ value: "chat", label: "Text Chat" },
			{ value: "voice", label: "Voice Mode" },
		],
	},
];

export default function OnboardPage() {
	const router = useRouter();
	const [stepIdx, setStepIdx] = useState(0);
	const [answers, setAnswers] = useState<{ [key: string]: string }>({});
	const [inputValue, setInputValue] = useState("");
	const [rangeValue, setRangeValue] = useState(18);
	const [error, setError] = useState("");

	const step = steps[stepIdx];

	function handleOption(value: string) {
		setError("");
		setAnswers((a) => ({ ...a, [step.key]: value }));
		setInputValue("");
		if (stepIdx === steps.length - 1) {
			// Store answers in localStorage for context/memory
			localStorage.setItem(
				"cb.onboard",
				JSON.stringify({ ...answers, [step.key]: value })
			);
			const userId = localStorage.getItem("cb.uid"); // or your user id logic
			fetch("/api/memories", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					userId,
					quiz: { ...answers, [step.key]: value },
				}),
			});
			// Redirect to selected mode
			if (value === "chat") router.push("/chat");
			else router.push("/voice");
		} else {
			setStepIdx(stepIdx + 1);
		}
	}

	function handleInputContinue() {
		if (!inputValue.trim()) {
			setError("Please enter your name.");
			return;
		}
		setAnswers((a) => ({ ...a, [step.key]: inputValue.trim() }));
		setInputValue("");
		setError("");
		setStepIdx(stepIdx + 1);
	}

	function handleRangeContinue() {
		setAnswers((a) => ({ ...a, [step.key]: String(rangeValue) }));
		setError("");
		setStepIdx(stepIdx + 1);
	}

	function handleBack() {
		setError("");
		setInputValue("");
		setStepIdx(Math.max(0, stepIdx - 1));
	}

	return (
		<main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-emerald-50 via-white to-emerald-100">
			<div className="w-full max-w-md bg-white/90 rounded-2xl shadow-xl p-8 flex flex-col items-center">
				<div className="flex items-center gap-3 mb-6">
					<div className="rounded-full bg-emerald-500 text-white font-bold w-12 h-12 flex items-center justify-center text-2xl">
						CB
					</div>
					<span className="text-2xl font-bold text-emerald-700">
						CalmBuddy
					</span>
				</div>
				<div className="w-full">
					<div className="mb-2 text-emerald-700 font-semibold text-lg">{`Step ${
						stepIdx + 1
					} of ${steps.length}`}</div>
					<div className="mb-6 text-2xl font-extrabold text-emerald-800">
						{step.question}
					</div>
					{step.input ? (
						<div className="flex flex-col gap-4">
							<input
								type="text"
								value={inputValue}
								onChange={(e) => setInputValue(e.target.value)}
								placeholder={step.placeholder}
								className="border border-emerald-300 rounded-lg px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
							/>
							<button
								onClick={handleInputContinue}
								className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl px-6 py-3 text-lg shadow"
							>
								Continue
							</button>
						</div>
					) : step.range ? (
						<div className="flex flex-col gap-4 items-center">
							<input
								type="range"
								min={step.min}
								max={step.max}
								value={rangeValue}
								onChange={(e) => setRangeValue(Number(e.target.value))}
								className="w-full accent-emerald-500"
							/>
							<div className="text-lg text-emerald-700 font-semibold">
								Age: {rangeValue}
							</div>
							<button
								onClick={handleRangeContinue}
								className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl px-6 py-3 text-lg shadow"
							>
								Continue
							</button>
						</div>
					) : !step.input && !step.range && Array.isArray(step.options) ? (
						<div className="flex flex-col gap-4">
							{step.options.map((opt) => (
								<button
									key={opt.value}
									onClick={() => handleOption(opt.value)}
									className={`px-6 py-3 rounded-xl font-semibold text-lg shadow transition-all ${
										answers[step.key] === opt.value
											? "bg-emerald-600 text-white"
											: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
									}`}
								>
									{opt.label}
								</button>
							))}
						</div>
					) : null}
					<div className="flex justify-between items-center mt-8">
						{stepIdx > 0 && (
							<button
								onClick={handleBack}
								className="text-emerald-500 hover:underline font-medium"
							>
								Back
							</button>
						)}
						{error && (
							<span className="text-red-500 text-base">{error}</span>
						)}
					</div>
				</div>
				<div className="mt-8 text-xs text-emerald-400 text-center">
					Not medical therapy. If you feel unsafe, contact local help
					immediately.
				</div>
			</div>
		</main>
	);
}
