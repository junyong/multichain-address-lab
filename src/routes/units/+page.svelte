<script lang="ts">
	import { ArrowUpDown, Binary, Check, Copy, Info, Sparkles } from '@lucide/svelte';
	import { formatUnits, groupDigits, parseUnits } from '$lib/chain/units';
	import { Alert, AlertDescription, AlertTitle } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';

	const DECIMALS_PRESETS = [
		{ value: 0, label: '0' },
		{ value: 6, label: '6 · USDT' },
		{ value: 8, label: '8 · BTC' },
		{ value: 9, label: '9' },
		{ value: 12, label: '12' },
		{ value: 18, label: '18 · ETH' }
	];
	const DECIMALS_MAX = 36;

	let decimalsText = $state('18');
	let human = $state('');
	let raw = $state('');
	let editedField = $state<'human' | 'raw'>('human');
	let humanError = $state('');
	let rawError = $state('');
	let copiedField = $state<string | null>(null);

	const decimals = $derived.by(() => {
		const trimmed = decimalsText.trim();
		if (!/^\d+$/.test(trimmed)) return null;
		const parsed = Number(trimmed);
		return parsed <= DECIMALS_MAX ? parsed : null;
	});

	function toMessage(cause: unknown): string {
		return cause instanceof Error ? cause.message : '변환에 실패했습니다.';
	}

	function recompute() {
		humanError = '';
		rawError = '';

		if (decimals === null) return;

		if (editedField === 'human') {
			if (!human.trim()) {
				raw = '';
				return;
			}
			try {
				raw = parseUnits(human, decimals);
			} catch (cause) {
				raw = '';
				humanError = toMessage(cause);
			}
		} else {
			if (!raw.trim()) {
				human = '';
				return;
			}
			try {
				human = formatUnits(raw, decimals);
			} catch (cause) {
				human = '';
				rawError = toMessage(cause);
			}
		}
	}

	function selectDecimals(value: number) {
		decimalsText = String(value);
		recompute();
	}

	function loadHumanSample(value: string) {
		editedField = 'human';
		human = value;
		recompute();
	}

	async function copyToClipboard(text: string, fieldName: string) {
		try {
			await navigator.clipboard.writeText(text);
			copiedField = fieldName;
			setTimeout(() => {
				if (copiedField === fieldName) copiedField = null;
			}, 2000);
		} catch {
			// ignore copy error
		}
	}

	const groupedRaw = $derived(
		raw !== '' && !rawError && groupDigits(raw) !== raw ? groupDigits(raw) : ''
	);
</script>

<svelte:head>
	<title>수량 변환 · Multichain Address Lab</title>
</svelte:head>

<main class="tool-shell">
	<section class="tool-heading">
		<div>
			<Badge variant="outline" class="eyebrow"><Binary /> UNIT CONVERTER</Badge>
			<h1>토큰 수량 변환</h1>
			<p>
				사람이 읽는 단위와 최소 단위(wei)를 decimals 기준으로 양방향 변환합니다. 지수 표기(1e18)도
				입력할 수 있습니다.
			</p>
		</div>
	</section>

	<Card.Root class="units-panel">
		<Card.Header>
			<Card.Title>decimals 기준 선택</Card.Title>
			<Card.Description
				>토큰의 소수 자릿수를 고르면 두 필드가 실시간으로 연동됩니다.</Card.Description
			>
		</Card.Header>
		<Card.Content class="stack">
			<div class="units-decimals" role="group" aria-label="decimals 프리셋">
				{#each DECIMALS_PRESETS as preset (preset.value)}
					<Button
						variant={decimals === preset.value ? 'secondary' : 'outline'}
						size="sm"
						type="button"
						onclick={() => selectDecimals(preset.value)}
					>
						{preset.label}
					</Button>
				{/each}
				<label class="custom-decimals">
					<span>직접 입력</span>
					<Input
						type="number"
						min={0}
						max={DECIMALS_MAX}
						step={1}
						class="w-24"
						bind:value={decimalsText}
						oninput={recompute}
						aria-label="decimals 직접 입력"
					/>
				</label>
			</div>
			{#if decimals === null}
				<p class="error-text" role="alert">decimals는 0~{DECIMALS_MAX} 사이의 정수를 입력하세요.</p>
			{/if}

			<div class="field">
				<div class="unit-label-row">
					<label for="units-human">사람이 읽는 값 <small>(토큰 단위)</small></label>
					<Button
						variant="ghost"
						size="icon"
						aria-label="사람 단위 값 복사"
						disabled={!human}
						onclick={() => copyToClipboard(human, 'human')}
					>
						{#if copiedField === 'human'}<Check class="size-4 text-emerald-500" />{:else}<Copy
								class="size-4"
							/>{/if}
					</Button>
				</div>
				<Input
					id="units-human"
					bind:value={human}
					oninput={() => {
						editedField = 'human';
						recompute();
					}}
					placeholder="1"
					autocomplete="off"
					spellcheck="false"
					inputmode="decimal"
					class="mono h-14 text-lg font-semibold"
					aria-invalid={!!humanError}
				/>
				<p class="value-meta">
					{#if humanError}<span class="error-text" role="alert">{humanError}</span>{/if}
				</p>
			</div>

			<div class="units-divider" aria-hidden="true">
				<span class="divider-line"></span>
				<ArrowUpDown class="size-4" />
				<span class="divider-line"></span>
			</div>

			<div class="field">
				<div class="unit-label-row">
					<label for="units-raw">최소 단위 <small>(wei)</small></label>
					<Button
						variant="ghost"
						size="icon"
						aria-label="최소 단위 값 복사"
						disabled={!raw}
						onclick={() => copyToClipboard(raw, 'raw')}
					>
						{#if copiedField === 'raw'}<Check class="size-4 text-emerald-500" />{:else}<Copy
								class="size-4"
							/>{/if}
					</Button>
				</div>
				<Input
					id="units-raw"
					bind:value={raw}
					oninput={() => {
						editedField = 'raw';
						recompute();
					}}
					placeholder="1000000000000000000 또는 1e18"
					autocomplete="off"
					spellcheck="false"
					inputmode="numeric"
					class="mono h-14 text-lg font-semibold"
					aria-invalid={!!rawError}
				/>
				<p class="value-meta">
					{#if rawError}<span class="error-text" role="alert">{rawError}</span>
					{:else if groupedRaw}<span class="mono">{groupedRaw}</span>{/if}
				</p>
			</div>

			<div class="border-t border-border pt-2">
				<span class="mb-2 block text-xs font-medium text-muted-foreground">빠른 입력</span>
				<div class="flex flex-wrap gap-2">
					<Button variant="outline" size="sm" type="button" onclick={() => loadHumanSample('1')}>
						<Sparkles class="mr-1 size-3" /> 1 입력하기
					</Button>
					<Button variant="outline" size="sm" type="button" onclick={() => loadHumanSample('0.5')}>
						<Sparkles class="mr-1 size-3" /> 0.5 입력하기
					</Button>
				</div>
			</div>
		</Card.Content>
	</Card.Root>

	<Alert class="mx-auto mt-4 max-w-[720px]">
		<Info />
		<AlertTitle>정밀도 안내</AlertTitle>
		<AlertDescription>
			모든 계산은 부동소수점(<code>Number</code>) 대신 <code>BigInt</code> 문자열 연산으로 처리되어
			10<sup>18</sup> 이상 값에서도 정확합니다. decimals를 초과하는 소수는 잘리지 않고 오류로 안내합니다.
			모든 변환은 브라우저 내에서만 수행됩니다.
		</AlertDescription>
	</Alert>
</main>
