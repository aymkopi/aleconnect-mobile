import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
test('Home carousel uses start-aligned peek track, 12px gaps, hidden controls, content-sized cards, and 6-second autoplay',async()=>{
 const source=await read('src/features/home/home-screen.tsx');
 assert.ok(source.includes('align="start"'));
 assert.ok(source.includes('gap={UPDATE_CARD_GAP}'));
 assert.ok(source.includes('autoplayInterval={6000}'));
 assert.ok(source.includes('itemSize={updateCardWidth}'));
 assert.ok(source.includes('paddingLeft: UPDATE_SCREEN_GUTTER'));
 assert.ok(source.includes('style={{ height: "auto", top: 0 }}'));
 assert.ok(source.includes('height={updateCardHeight}'));
 assert.ok(source.includes('onContentHeight='));
 assert.ok(!source.includes('<Carousel.Dots'));
 assert.ok(!source.includes('<Carousel.Controls'));
});
test('list cards get exactly one compact separator instead of duplicated list gap',async()=>{
 for(const path of ['reports/main-screen','advisories/advisories-screen']) {
 const source=await read('src/features/'+path+'.tsx');
 const style=source.slice(source.indexOf('contentContainerStyle={{'),source.indexOf('ListHeaderComponent='));
 assert.match(source, /ItemSeparatorComponent=\{(?:CardSeparator|\(\) => <View style=\{\{ height: (?:12|16|CARD_GAP) \}\} \/>)\}/);
 assert.ok(!style.includes('gap: 12'));
 }
});
