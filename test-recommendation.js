import { loadConfig } from './dist/config.js';
import { Recommender } from './dist/skills/recommender.js';
import { scanSkillsDirectory } from './dist/skills/analyzer.js';

async function testRecommendation() {
  console.log('Testing Skill Recommendation System...\n');

  const config = loadConfig();
  const recommender = new Recommender();

  // Get official skills
  console.log('Loading official skills...');
  const officialSkills = await scanSkillsDirectory(config.officialSkillsDir, 'official');
  console.log(`✓ Loaded ${officialSkills.length} official skills\n`);

  // Test project analysis with skill-manager-mcp itself
  console.log('Analyzing skill-manager-mcp project...');
  const projectContext = await recommender.analyzeProject(config.officialSkillsDir);
  console.log('\nProject Context:');
  console.log('  Languages:', projectContext.languages.join(', ') || 'None');
  console.log('  Frameworks:', projectContext.frameworks.join(', ') || 'None');
  console.log('  Dependencies:', projectContext.dependencies.slice(0, 5).join(', ') || 'None');
  console.log('  Patterns:', projectContext.patterns.join(', ') || 'None');
  console.log('\nStructure:');
  for (const [dir, count] of Object.entries(projectContext.structure)) {
    console.log(`  - ${dir}: ${count}`);
  }

  // Get recommendations
  console.log('\nGetting recommendations...');
  const recommendations = await recommender.recommendSkills(projectContext, officialSkills);

  console.log(`\n✓ Found ${recommendations.length} recommendations\n`);

  if (recommendations.length > 0) {
    console.log('Top Recommendations:\n');
    for (const rec of recommendations.slice(0, 10)) {
      console.log(`1. [${rec.score}%] ${rec.skill.name}`);
      console.log(`   ${rec.skill.description.substring(0, 80)}...`);
      console.log(`   Reason: ${rec.reason}`);
      console.log(`   Category: ${rec.skill.category}`);
      console.log(`   Scripts: ${rec.skill.hasScripts ? 'Yes' : 'No'}`);
      console.log('');
    }
  } else {
    console.log('No recommendations found. Try analyzing a different project.\n');
  }

  // Test with a specific directory (if provided)
  if (process.argv[2]) {
    console.log(`\nAnalyzing custom directory: ${process.argv[2]}`);
    const customContext = await recommender.analyzeProject(process.argv[2]);
    console.log('\nCustom Project Context:');
    console.log('  Languages:', customContext.languages.join(', ') || 'None');
    console.log('  Frameworks:', customContext.frameworks.join(', ') || 'None');

    const customRecs = await recommender.recommendSkills(customContext, officialSkills);
    console.log(`\n✓ Found ${customRecs.length} recommendations for custom project\n`);

    if (customRecs.length > 0) {
      console.log('Top 5 Recommendations:\n');
      for (const rec of customRecs.slice(0, 5)) {
        console.log(`1. [${rec.score}%] ${rec.skill.name}`);
        console.log(`   ${rec.skill.description.substring(0, 80)}...`);
        console.log(`   Reason: ${rec.reason}\n`);
      }
    }
  }

  console.log('✓ Test completed successfully!');
}

testRecommendation().catch((error) => {
  console.error('\n✗ Test failed:', error);
  process.exit(1);
});
