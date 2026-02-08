// Church Management System JavaScript
class ChurchManagementSystem {
    constructor() {
        this.currentSection = 'dashboard';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadDashboardData();
        this.setupFilters();
    }

    setupEventListeners() {
        // Navigation menu
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.getAttribute('data-section');
                this.showSection(section);
            });
        });

        // Menu toggle for mobile
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.querySelector('.sidebar');
        
        if (menuToggle) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('open');
            });
        }

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });

        // Add button event listeners
        this.setupAddButtons();
    }

    setupAddButtons() {
        const addButtons = {
            'addFinancialBtn': 'financial',
            'addEventBtn': 'events',
            'addMemberBtn': 'members',
            'addAnnouncementBtn': 'announcements'
        };

        Object.entries(addButtons).forEach(([buttonId, section]) => {
            const button = document.getElementById(buttonId);
            if (button) {
                button.addEventListener('click', () => {
                    this.showAddModal(section);
                });
            }
        });
    }

    showSection(sectionName) {
        console.log('showSection called with:', sectionName);
        
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show selected section
        const targetSection = document.getElementById(sectionName);
        if (targetSection) {
            targetSection.classList.add('active');
            console.log('Section activated:', sectionName);
        }

        // Update navigation
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('data-section') === sectionName) {
                item.classList.add('active');
            }
        });

        // Load data for specific sections
        switch (sectionName) {
            case 'reports':
                console.log('Loading reports data...');
                loadReportsOverview();
                break;
            case 'attendance':
                loadAttendanceData();
                break;
            case 'announcements':
                loadAnnouncementData();
                break;
        }

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        const titles = {
            'dashboard': 'Dashboard',
            'financial': 'Financial Management',
            'events': 'Event Management',
            'attendance': 'Attendance Management',
            'members': 'Member Management',
            'announcements': 'Announcement Management'
        };
        if (pageTitle) {
            pageTitle.textContent = titles[sectionName] || 'Dashboard';
        }

        this.currentSection = sectionName;

        // Load section-specific data
        this.loadSectionData(sectionName);

        // Close mobile menu
        const sidebar = document.querySelector('.sidebar');
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('open');
        }
    }

    loadSectionData(sectionName) {
        switch (sectionName) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'financial':
                this.loadFinancialData();
                break;
            case 'events':
                this.loadEventsData();
                break;
            case 'attendance':
                loadAttendanceData();
                break;
            case 'members':
                this.loadMembersData();
                break;
            case 'announcements':
                this.loadAnnouncementsData();
                break;
        }
    }

    async loadDashboardData() {
        console.log('=== LOADING DASHBOARD DATA ===');
        
        // Update current date
        this.updateCurrentDate();
        
        try {
            // Load all dashboard data in parallel
            const [financialData, membershipData, eventsData, announcementsData] = await Promise.all([
                fetch('api/reports.php?type=financial').then(r => r.json()),
                fetch('api/reports.php?type=membership').then(r => r.json()),
                fetch('api/reports.php?type=events').then(r => r.json()),
                fetch('api/announcements.php?action=list').then(r => r.json())
            ]);

            // Extract data
            const totalRevenue = financialData.success ? financialData.data.summary.total : 0;
            const totalMembers = membershipData.success ? membershipData.data.total : 0;
            const upcomingEvents = eventsData.success ? 
                eventsData.data.status_distribution?.find(s => s.status === 'planned')?.count || 0 : 0;
            const activeAnnouncements = announcementsData.success ? 
                announcementsData.data.filter(a => a.status === 'active').length : 0;

            // Update dashboard stats
            this.updateDashboardStats({
                totalMembers,
                totalRevenue,
                upcomingEvents,
                activeAnnouncements
            });

            // Load recent activity
            this.loadRecentActivity();

            console.log('Dashboard data loaded successfully');
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            // Fallback to placeholder data
            this.updateDashboardStats({
                totalMembers: 0,
                totalRevenue: 0,
                upcomingEvents: 0,
                activeAnnouncements: 0
            });
        }
    }

    updateCurrentDate() {
        const currentDateElement = document.getElementById('currentDate');
        if (currentDateElement) {
            const now = new Date();
            const options = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            currentDateElement.textContent = now.toLocaleDateString('en-US', options);
        }
    }

    updateDashboardStats(stats) {
        const elements = {
            totalMembers: document.getElementById('totalMembers'),
            totalRevenue: document.getElementById('totalRevenue'),
            upcomingEvents: document.getElementById('upcomingEvents'),
            activeAnnouncements: document.getElementById('activeAnnouncements')
        };

        Object.entries(elements).forEach(([key, element]) => {
            if (element) {
                if (key === 'totalRevenue') {
                    element.textContent = `₵${stats[key].toLocaleString()}`;
                } else {
                    element.textContent = stats[key].toLocaleString();
                }
            }
        });
    }

    async loadRecentActivity() {
        try {
            const activityList = document.getElementById('recentActivity');
            if (!activityList) return;

            // Load recent data from various sources
            const [financialData, eventsData, announcementsData] = await Promise.all([
                fetch('api/reports.php?type=financial').then(r => r.json()),
                fetch('api/reports.php?type=events').then(r => r.json()),
                fetch('api/announcements.php?action=list').then(r => r.json())
            ]);

            const activities = [];

            // Add recent financial activities
            if (financialData.success) {
                const summary = financialData.data.summary;
                activities.push({
                    type: 'financial',
                    icon: 'fas fa-dollar-sign',
                    message: `Total revenue: ${formatCurrency(summary.total)}`,
                    time: 'Just now',
                    color: 'success'
                });
            }

            // Add recent events
            if (eventsData.success && eventsData.data.recent_events) {
                eventsData.data.recent_events.slice(0, 2).forEach(event => {
                    activities.push({
                        type: 'event',
                        icon: 'fas fa-calendar-alt',
                        message: `New event: ${event.name}`,
                        time: formatDate(event.date),
                        color: 'info'
                    });
                });
            }

            // Add recent announcements
            if (announcementsData.success) {
                announcementsData.data.slice(0, 2).forEach(announcement => {
                    activities.push({
                        type: 'announcement',
                        icon: 'fas fa-bullhorn',
                        message: `New announcement: ${announcement.title}`,
                        time: formatDate(announcement.date),
                        color: 'warning'
                    });
                });
            }

            // Sort by time (most recent first)
            activities.sort((a, b) => new Date(b.time) - new Date(a.time));

            // Display activities
            if (activities.length > 0) {
                activityList.innerHTML = activities.slice(0, 5).map(activity => `
                    <div class="activity-item">
                        <div class="activity-icon ${activity.color}">
                            <i class="${activity.icon}"></i>
                        </div>
                        <div class="activity-content">
                            <p class="activity-message">${activity.message}</p>
                            <span class="activity-time">${activity.time}</span>
                        </div>
                    </div>
                `).join('');
            } else {
                activityList.innerHTML = '<p class="no-data">No recent activity to display</p>';
            }
        } catch (error) {
            console.error('Error loading recent activity:', error);
            const activityList = document.getElementById('recentActivity');
            if (activityList) {
                activityList.innerHTML = '<p class="no-data">Error loading recent activity</p>';
            }
        }
    }

    async loadFinancialData() {
        try {
            const response = await this.fetchData('financial.php');
            if (response && response.success) {
                this.updateFinancialCards(response.data);
                this.updateFinancialSummary(response.summary);
            } else {
                this.displayFinancialError('Failed to load financial data');
            }
        } catch (error) {
            console.error('Error loading financial data:', error);
            this.displayFinancialError('Error loading financial data');
        }
    }

    updateFinancialCards(data) {
        const elements = {
            titheAmount: document.getElementById('titheAmount'),
            offeringAmount: document.getElementById('offeringAmount'),
            duesAmount: document.getElementById('duesAmount'),
            specialAmount: document.getElementById('specialAmount')
        };

        if (elements.titheAmount) elements.titheAmount.textContent = this.formatCurrency(data.tithe || 0);
        if (elements.offeringAmount) elements.offeringAmount.textContent = this.formatCurrency(data.offering || 0);
        if (elements.duesAmount) elements.duesAmount.textContent = this.formatCurrency(data.dues || 0);
        if (elements.specialAmount) elements.specialAmount.textContent = this.formatCurrency(data.special || 0);
    }

    updateFinancialSummary(summary) {
        const elements = {
            summaryTithe: document.getElementById('summaryTithe'),
            summaryOffering: document.getElementById('summaryOffering'),
            summaryDues: document.getElementById('summaryDues'),
            summarySpecial: document.getElementById('summarySpecial'),
            grandTotal: document.getElementById('grandTotal')
        };

        if (elements.summaryTithe) elements.summaryTithe.textContent = this.formatCurrency(summary.tithe || 0);
        if (elements.summaryOffering) elements.summaryOffering.textContent = this.formatCurrency(summary.offering || 0);
        if (elements.summaryDues) elements.summaryDues.textContent = this.formatCurrency(summary.dues || 0);
        if (elements.summarySpecial) elements.summarySpecial.textContent = this.formatCurrency(summary.special || 0);
        
        const grandTotal = (summary.tithe || 0) + (summary.offering || 0) + (summary.dues || 0) + (summary.special || 0);
        if (elements.grandTotal) elements.grandTotal.textContent = this.formatCurrency(grandTotal);
    }

    displayFinancialError(message) {
        console.error('Financial data error:', message);
        // Set default values on error
        this.updateFinancialCards({ tithe: 0, offering: 0, dues: 0, special: 0 });
        this.updateFinancialSummary({ tithe: 0, offering: 0, dues: 0, special: 0 });
    }

    async loadEventsData() {
        try {
            const response = await this.fetchData('events.php');
            if (response && response.success) {
                this.updateEventsCards(response.data);
                this.updateEventsSummary(response.summary);
            } else {
                this.displayEventsError('Failed to load events data');
            }
        } catch (error) {
            console.error('Error loading events data:', error);
            this.displayEventsError('Error loading events data');
        }
    }

    updateEventsCards(data) {
        const elements = {
            regularServicesCount: document.getElementById('regularServicesCount'),
            specialEventsCount: document.getElementById('specialEventsCount'),
            ministryEventsCount: document.getElementById('ministryEventsCount'),
            communityEventsCount: document.getElementById('communityEventsCount')
        };

        if (elements.regularServicesCount) elements.regularServicesCount.textContent = data.regular_services || 0;
        if (elements.specialEventsCount) elements.specialEventsCount.textContent = data.special_events || 0;
        if (elements.ministryEventsCount) elements.ministryEventsCount.textContent = data.ministry_events || 0;
        if (elements.communityEventsCount) elements.communityEventsCount.textContent = data.community_events || 0;
    }

    updateEventsSummary(summary) {
        const elements = {
            thisWeekEvents: document.getElementById('thisWeekEvents'),
            thisMonthEvents: document.getElementById('thisMonthEvents'),
            totalAttendance: document.getElementById('totalAttendance'),
            activeEvents: document.getElementById('activeEvents')
        };

        if (elements.thisWeekEvents) elements.thisWeekEvents.textContent = summary.this_week || 0;
        if (elements.thisMonthEvents) elements.thisMonthEvents.textContent = summary.this_month || 0;
        if (elements.totalAttendance) elements.totalAttendance.textContent = this.formatNumber(summary.total_attendance || 0);
        if (elements.activeEvents) elements.activeEvents.textContent = summary.active_events || 0;
    }

    displayEventsError(message) {
        console.error('Events data error:', message);
        // Set default values on error - show zeros when no data
        this.updateEventsCards({ regular_services: 0, special_events: 0, ministry_events: 0, community_events: 0 });
        this.updateEventsSummary({ this_week: 0, this_month: 0, total_attendance: 0, active_events: 0 });
    }

    formatNumber(num) {
        return new Intl.NumberFormat('en-US').format(num);
    }

    async loadMembersData() {
        try {
            const response = await this.fetchData('members.php');
            if (response && response.success) {
                this.displayMembers(response.data);
                this.updateMembersSummary(response.summary);
            } else {
                this.displayMembersError('Failed to load members data');
            }
        } catch (error) {
            console.error('Error loading members:', error);
            this.displayMembersError('Error loading members data');
        }
    }

    displayMembers(members) {
        const tableBody = document.getElementById('membersTableBody');
        if (!tableBody) return;

        if (members.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="no-data">No members found</td></tr>';
            return;
        }

        tableBody.innerHTML = members.map(member => `
            <tr>
                <td>${member.name}</td>
                <td><span class="status-badge ${member.status}">${member.status.toUpperCase()}</span></td>
                <td>${member.phone || '-'}</td>
                <td>${member.email || '-'}</td>
                <td>${this.formatDate(member.join_date)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="viewMember(${member.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" onclick="editMember(${member.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteMember(${member.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    displayMembersError(message) {
        const tableBody = document.getElementById('membersTableBody');
        if (tableBody) {
            tableBody.innerHTML = `<tr><td colspan="6" class="no-data">${message}</td></tr>`;
        }
    }

    updateMembersSummary(summary) {
        const elements = {
            totalPeople: document.getElementById('totalPeople'),
            activeMembers: document.getElementById('activeMembers'),
            visitors: document.getElementById('visitors'),
            prospects: document.getElementById('prospects')
        };

        if (elements.totalPeople) elements.totalPeople.textContent = summary.total || 0;
        if (elements.activeMembers) elements.activeMembers.textContent = summary.active || 0;
        if (elements.visitors) elements.visitors.textContent = summary.visitors || 0;
        if (elements.prospects) elements.prospects.textContent = summary.prospects || 0;
    }

    loadAnnouncementsData() {
        loadAnnouncementData();
    }

    setupFilters() {
        // Financial filters
        const financialFilters = ['financialTypeFilter', 'financialStatusFilter', 'financialDateFilter'];
        financialFilters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', () => {
                    this.applyFinancialFilters();
                });
            }
        });

        // Events filters
        const eventsFilters = ['eventTypeFilter', 'eventStatusFilter'];
        eventsFilters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', () => {
                    this.applyEventsFilters();
                });
            }
        });

        // Members filters
        const membersFilters = ['memberStatusFilter', 'memberSearch'];
        membersFilters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', () => {
                    this.applyMembersFilters();
                });
                if (filterId === 'memberSearch') {
                    filter.addEventListener('input', () => {
                        this.applyMembersFilters();
                    });
                }
            }
        });

        // Announcements filters
        setupAnnouncementFilters();
    }

    applyFinancialFilters() {
        // Placeholder for financial filtering logic
        console.log('Applying financial filters...');
    }

    applyEventsFilters() {
        // Placeholder for events filtering logic
        console.log('Applying events filters...');
    }

    async applyMembersFilters() {
        const statusFilter = document.getElementById('memberStatusFilter')?.value || '';
        const searchTerm = document.getElementById('memberSearch')?.value || '';
        
        try {
            const params = new URLSearchParams();
            if (statusFilter) params.append('status', statusFilter);
            if (searchTerm) params.append('search', searchTerm);
            
            const response = await this.fetchData(`members.php?${params.toString()}`);
            if (response && response.success) {
                this.displayMembers(response.data);
                this.updateMembersSummary(response.summary);
            } else {
                this.displayMembersError('Failed to filter members');
            }
        } catch (error) {
            console.error('Error filtering members:', error);
            this.displayMembersError('Error filtering members');
        }
    }

    applyAnnouncementsFilters() {
        // Placeholder for announcements filtering logic
        console.log('Applying announcements filters...');
    }

    showAddModal(section) {
        if (section === 'members') {
            this.showAddMemberModal();
        } else if (section === 'announcements') {
            showAddAnnouncementModal();
        } else {
            console.log(`Showing add modal for ${section}`);
            alert(`Add ${section} functionality will be implemented in the next step.`);
        }
    }

    showAddMemberModal() {
        // Remove any existing modal first
        const existingModal = document.getElementById('addMemberModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        const modalHtml = `
            <div class="modal-overlay" id="addMemberModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Add New Person</h3>
                        <button class="modal-close" onclick="closeAddMemberModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="addMemberForm">
                            <div class="form-group">
                                <label for="newMemberName">Name *</label>
                                <input type="text" id="newMemberName" name="name" required>
                            </div>
                            <div class="form-group">
                                <label for="newMemberPhone">Phone</label>
                                <input type="text" id="newMemberPhone" name="phone">
                            </div>
                            <div class="form-group">
                                <label for="newMemberEmail">Email</label>
                                <input type="email" id="newMemberEmail" name="email">
                            </div>
                            <div class="form-group">
                                <label for="newMemberStatus">Status *</label>
                                <select id="newMemberStatus" name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="active">Active Member</option>
                                    <option value="visitor">Visitor</option>
                                    <option value="prospect">Prospect</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="transferred">Transferred</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="newMemberJoinDate">Join Date *</label>
                                <input type="date" id="newMemberJoinDate" name="join_date" required>
                            </div>
                            <div class="form-group">
                                <label for="newMemberAddress">Address</label>
                                <textarea id="newMemberAddress" name="address" rows="3"></textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeAddMemberModal()">Cancel</button>
                        <button type="button" class="btn btn-orange" onclick="saveNewMember()">Add Person</button>
                    </div>
                </div>
            </div>
        `;
        
        // Add modal to page
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Set today's date as default after a small delay to ensure modal is rendered
        setTimeout(() => {
            const joinDateField = document.getElementById('newMemberJoinDate');
            if (joinDateField) {
                const today = new Date().toISOString().split('T')[0];
                joinDateField.value = today;
            }
        }, 100);
    }

    // Utility methods for future database integration
    async fetchData(endpoint) {
        try {
            // Use relative path for API calls
            const url = `api/${endpoint}`;
            
            console.log('Fetching from:', url);
            console.log('Current location:', window.location.href);
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching data:', error);
            
            // Show user-friendly error message
            if (error.message.includes('Failed to fetch')) {
                alert('Error: Cannot connect to the server. Please make sure:\n1. XAMPP is running\n2. You are accessing the site via http://localhost/church/\n3. The API endpoint exists');
            } else if (error.message.includes('404')) {
                alert('Error: API file not found (404). Please check:\n1. Go to http://localhost/church/debug.php\n2. Verify the api/members.php file exists\n3. Check XAMPP Apache is running');
            }
            
            return null;
        }
    }

    async postData(endpoint, data) {
        try {
            const url = `api/${endpoint}`;
            
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Error posting data:', error);
            return null;
        }
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-GH', {
            style: 'currency',
            currency: 'GHS'
        }).format(amount);
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatDateTime(dateString, timeString) {
        const date = new Date(`${dateString}T${timeString}`);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }
}

// Global utility functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-GH', {
        style: 'currency',
        currency: 'GHS'
    }).format(amount);
}

// Global function for quick actions
function showSection(sectionName) {
    if (window.churchSystem) {
        window.churchSystem.showSection(sectionName);
    }
}

// Load Attendance Data Function
async function loadAttendanceData() {
    try {
        console.log('Loading attendance data...');
        
        // Load both stats and records
        const [statsResponse, recordsResponse] = await Promise.all([
            fetch('api/attendance.php?action=stats'),
            fetch('api/attendance.php?action=list')
        ]);
        
        const statsData = await statsResponse.json();
        const recordsData = await recordsResponse.json();
        
        if (statsData.success) {
            console.log('Attendance stats loaded:', statsData);
            updateAttendanceCards(statsData.data.stats);
        } else {
            console.error('Failed to load attendance stats:', statsData.error);
            showZeroAttendanceData();
        }
        
        if (recordsData.success) {
            console.log('Attendance records loaded:', recordsData);
            displayAttendanceRecords(recordsData.data);
        } else {
            console.error('Failed to load attendance records:', recordsData.error);
            displayAttendanceError('Failed to load attendance records');
        }
    } catch (error) {
        console.error('Error loading attendance data:', error);
        showZeroAttendanceData();
        displayAttendanceError('Error loading attendance data');
    }
}
function updateAttendanceCards(stats) {
    console.log('Updating attendance cards with stats:', stats);
    
    // Update main attendance cards
    const totalServicesElement = document.getElementById('totalServicesCount');
    const totalAttendanceElement = document.getElementById('totalAttendanceCount');
    const visitorsElement = document.getElementById('visitorsCount');
    const averageElement = document.getElementById('averageAttendanceCount');
    
    console.log('Found elements:', {
        totalServices: !!totalServicesElement,
        totalAttendance: !!totalAttendanceElement,
        visitors: !!visitorsElement,
        average: !!averageElement
    });
    
    if (totalServicesElement) {
        totalServicesElement.textContent = stats.total_services || 0;
        console.log('Updated totalServicesCount to:', stats.total_services || 0);
    }
    if (totalAttendanceElement) {
        totalAttendanceElement.textContent = stats.peak_attendance || 0;
        console.log('Updated totalAttendanceCount to:', stats.peak_attendance || 0);
    }
    if (visitorsElement) {
        visitorsElement.textContent = stats.total_visitors || 0;
        console.log('Updated visitorsCount to:', stats.total_visitors || 0);
    }
    if (averageElement) {
        averageElement.textContent = Math.round(parseFloat(stats.avg_attendance) || 0);
        console.log('Updated averageAttendanceCount to:', Math.round(parseFloat(stats.avg_attendance) || 0));
    }
    
    // Update summary cards
    const thisWeekElement = document.getElementById('thisWeekAttendance');
    const thisMonthElement = document.getElementById('thisMonthAttendance');
    const totalRecordsElement = document.getElementById('totalRecords');
    const activeServicesElement = document.getElementById('activeServices');
    
    console.log('Found summary elements:', {
        thisWeek: !!thisWeekElement,
        thisMonth: !!thisMonthElement,
        totalRecords: !!totalRecordsElement,
        activeServices: !!activeServicesElement
    });
    
    if (thisWeekElement) {
        thisWeekElement.textContent = stats.total_services || 0;
        console.log('Updated thisWeekAttendance to:', stats.total_services || 0);
    }
    if (thisMonthElement) {
        thisMonthElement.textContent = stats.total_services || 0;
        console.log('Updated thisMonthAttendance to:', stats.total_services || 0);
    }
    if (totalRecordsElement) {
        totalRecordsElement.textContent = stats.total_services || 0;
        console.log('Updated totalRecords to:', stats.total_services || 0);
    }
    if (activeServicesElement) {
        activeServicesElement.textContent = stats.total_services || 0;
        console.log('Updated activeServices to:', stats.total_services || 0);
    }
}

function showZeroAttendanceData() {
    console.log('Setting attendance data to zero');
    // Show zeros when no data is available
    const elements = [
        'totalServicesCount', 'totalAttendanceCount', 'visitorsCount', 'averageAttendanceCount',
        'thisWeekAttendance', 'thisMonthAttendance', 'totalRecords', 'activeServices'
    ];
    
    elements.forEach(id => {
        const element = document.getElementById(id);
        console.log(`Element ${id}:`, !!element);
        if (element) {
            element.textContent = '0';
            console.log(`Updated ${id} to 0`);
        } else {
            console.log(`Element ${id} not found`);
        }
    });
}

function displayAttendanceRecords(records) {
    const tableBody = document.querySelector('#attendance .members-table tbody');
    if (!tableBody) {
        console.error('Attendance table body not found');
        return;
    }
    
    if (records.length === 0) {
        tableBody.innerHTML = `
            <tr class="no-data">
                <td colspan="10" style="text-align: center; padding: 40px; color: #cccccc; font-style: italic;">
                    No attendance records found
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = records.map(record => `
        <tr>
            <td><input type="checkbox" class="form-check-input"></td>
            <td>${record.service_name || 'N/A'}</td>
            <td>${formatDate(record.service_date)}</td>
            <td>${record.total_attendance || 0}</td>
            <td>${record.first_time_visitors || 0}</td>
            <td>${record.children_count || 0}</td>
            <td>${record.adults_count || 0}</td>
            <td>${record.seniors_count || 0}</td>
            <td>${record.notes || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon btn-info" onclick="viewAttendanceRecord(${record.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon btn-warning" onclick="editAttendanceRecord(${record.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon btn-danger" onclick="deleteAttendanceRecord(${record.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displayAttendanceError(message) {
    const tableBody = document.querySelector('#attendance .members-table tbody');
    if (tableBody) {
        tableBody.innerHTML = `
            <tr class="no-data">
                <td colspan="10" style="text-align: center; padding: 40px; color: #dc3545; font-style: italic;">
                    ${message}
                </td>
            </tr>
        `;
    }
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Attendance record action functions
function viewAttendanceRecord(id) {
    console.log('View attendance record:', id);
    // TODO: Implement view attendance record modal
}

function editAttendanceRecord(id) {
    console.log('Edit attendance record:', id);
    // TODO: Implement edit attendance record modal
}

function deleteAttendanceRecord(id) {
    if (confirm('Are you sure you want to delete this attendance record?')) {
        console.log('Delete attendance record:', id);
        // TODO: Implement delete attendance record
    }
}

// Attendance type navigation function
function showAttendanceType(type) {
    console.log('Show attendance type:', type);
    // TODO: Implement attendance type filtering
    alert(`${type} attendance filtering will be implemented next.`);
}

// Initialize the system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.churchSystem = new ChurchManagementSystem();
    
    // Load overview data when page loads
    setTimeout(() => {
        console.log('Page loaded, starting data load...');
        loadReportsOverview();
    }, 2000);
});

// Handle window resize for responsive behavior
window.addEventListener('resize', () => {
    const sidebar = document.querySelector('.sidebar');
    if (window.innerWidth > 768) {
        sidebar.classList.remove('open');
    }
});

// Member Action Functions
async function viewMember(memberId) {
    try {
        const response = await fetch(`api/members.php?id=${memberId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const member = data.data[0];
            showMemberModal(member, 'view');
        } else {
            alert('Error loading member details');
        }
    } catch (error) {
        console.error('Error viewing member:', error);
        alert('Error loading member details');
    }
}

async function editMember(memberId) {
    try {
        const response = await fetch(`api/members.php?id=${memberId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const member = data.data[0];
            showMemberModal(member, 'edit');
        } else {
            alert('Error loading member details');
        }
    } catch (error) {
        console.error('Error editing member:', error);
        alert('Error loading member details');
    }
}

async function deleteMember(memberId) {
    if (confirm('Are you sure you want to delete this member? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/members.php?id=${memberId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (data.success) {
                alert('Member deleted successfully');
                // Reload members data
                if (window.churchSystem) {
                    window.churchSystem.loadMembersData();
                }
            } else {
                alert('Error deleting member: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting member:', error);
            alert('Error deleting member');
        }
    }
}

function showMemberModal(member, mode) {
    // Create modal HTML
    const modalHtml = `
        <div class="modal-overlay" id="memberModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${mode === 'view' ? 'View Member' : 'Edit Member'}</h3>
                    <button class="modal-close" onclick="closeMemberModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="memberForm">
                        <div class="form-group">
                            <label for="memberName">Name *</label>
                            <input type="text" id="memberName" name="name" value="${member.name || ''}" ${mode === 'view' ? 'readonly' : ''} required>
                        </div>
                        <div class="form-group">
                            <label for="memberPhone">Phone</label>
                            <input type="text" id="memberPhone" name="phone" value="${member.phone || ''}" ${mode === 'view' ? 'readonly' : ''}>
                        </div>
                        <div class="form-group">
                            <label for="memberEmail">Email</label>
                            <input type="email" id="memberEmail" name="email" value="${member.email || ''}" ${mode === 'view' ? 'readonly' : ''}>
                        </div>
                        <div class="form-group">
                            <label for="memberStatus">Status *</label>
                            <select id="memberStatus" name="status" ${mode === 'view' ? 'disabled' : ''} required>
                                <option value="active" ${member.status === 'active' ? 'selected' : ''}>Active Member</option>
                                <option value="visitor" ${member.status === 'visitor' ? 'selected' : ''}>Visitor</option>
                                <option value="prospect" ${member.status === 'prospect' ? 'selected' : ''}>Prospect</option>
                                <option value="inactive" ${member.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                                <option value="transferred" ${member.status === 'transferred' ? 'selected' : ''}>Transferred</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="memberJoinDate">Join Date *</label>
                            <input type="date" id="memberJoinDate" name="join_date" value="${member.join_date || ''}" ${mode === 'view' ? 'readonly' : ''} required>
                        </div>
                        <div class="form-group">
                            <label for="memberAddress">Address</label>
                            <textarea id="memberAddress" name="address" ${mode === 'view' ? 'readonly' : ''}>${member.address || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeMemberModal()">Close</button>
                    ${mode === 'edit' ? `<button type="button" class="btn btn-orange" onclick="saveMember(${member.id})">Save Changes</button>` : ''}
                </div>
            </div>
        </div>
    `;
    
    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeMemberModal() {
    const modal = document.getElementById('memberModal');
    if (modal) {
        modal.remove();
    }
}

async function saveMember(memberId) {
    const form = document.getElementById('memberForm');
    const formData = new FormData(form);
    
    const memberData = {
        id: memberId,
        name: formData.get('name'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        status: formData.get('status'),
        join_date: formData.get('join_date'),
        address: formData.get('address')
    };
    
    try {
        const response = await fetch(`api/members.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(memberData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Member updated successfully');
            closeMemberModal();
            // Reload members data
            if (window.churchSystem) {
                window.churchSystem.loadMembersData();
            }
        } else {
            alert('Error updating member: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating member:', error);
        alert('Error updating member');
    }
}

// Add Member Modal Functions
function closeAddMemberModal() {
    const modal = document.getElementById('addMemberModal');
    if (modal) {
        modal.remove();
    }
}


async function saveNewMember() {
    const form = document.getElementById('addMemberForm');
    if (!form) {
        alert('Form not found. Please try again.');
        return;
    }
    
    // Get the modal first, then find fields within it
    const modal = document.getElementById('addMemberModal');
    if (!modal) {
        alert('Modal not found. Please try again.');
        return;
    }
    
    // Get data directly from input fields within the modal
    const nameField = modal.querySelector('#newMemberName');
    const statusField = modal.querySelector('#newMemberStatus');
    const joinDateField = modal.querySelector('#newMemberJoinDate');
    
    // Get values directly from input fields
    const name = nameField ? nameField.value.trim() : '';
    const status = statusField ? statusField.value : '';
    const joinDate = joinDateField ? joinDateField.value : '';
    
    if (!name || !status || !joinDate) {
        alert('Please fill in all required fields (Name, Status, and Join Date)');
        return;
    }
    
    // Get other field values directly as well
    const phoneField = modal.querySelector('#newMemberPhone');
    const emailField = modal.querySelector('#newMemberEmail');
    const addressField = modal.querySelector('#newMemberAddress');
    
    const memberData = {
        name: name,
        phone: phoneField ? phoneField.value.trim() : null,
        email: emailField ? emailField.value.trim() : null,
        status: status,
        join_date: joinDate,
        address: addressField ? addressField.value.trim() : null
    };
    
    try {
        const response = await fetch('api/members.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(memberData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Person added successfully!');
            closeAddMemberModal();
            // Reload members data
            if (window.churchSystem) {
                window.churchSystem.loadMembersData();
            }
        } else {
            alert('Error adding person: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding member:', error);
        alert('Error adding person. Please try again.');
    }
}

// Export Members Function
async function exportMembers() {
    try {
        // Get current filter values
        const statusFilter = document.getElementById('memberStatusFilter')?.value || '';
        const searchTerm = document.getElementById('memberSearch')?.value || '';
        
        // Build query parameters
        const params = new URLSearchParams();
        if (statusFilter) params.append('status', statusFilter);
        if (searchTerm) params.append('search', searchTerm);
        
        // Fetch data
        const response = await fetch(`api/members.php?${params.toString()}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            // Convert to CSV
            const csv = convertToCSV(data.data);
            
            // Create and download file
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `church_members_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            
            alert('Members data exported successfully!');
        } else {
            alert('Error exporting data: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error exporting members:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertToCSV(data) {
    if (data.length === 0) return '';
    
    // CSV headers
    const headers = ['Name', 'Status', 'Phone', 'Email', 'Join Date', 'Address'];
    
    // Convert data to CSV format
    const csvRows = [headers.join(',')];
    
    data.forEach(member => {
        const row = [
            `"${member.name || ''}"`,
            `"${member.status || ''}"`,
            `"${member.phone || ''}"`,
            `"${member.email || ''}"`,
            `"${member.join_date || ''}"`,
            `"${member.address || ''}"`
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}

// Financial Card Navigation Functions
function showFinancialType(type) {
    if (type === 'tithe') {
        showTitheCollection();
    } else if (type === 'offering') {
        showOfferingCollection();
    } else if (type === 'dues') {
        showDuesCollection();
    } else if (type === 'special') {
        showSpecialGiving();
    } else {
        // For other types, show an alert for now
        alert(`${type} page will be implemented next.\n\nThis will show detailed transactions, add new entries, and manage ${type} data.`);
    }
}

function showTitheCollection() {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show tithe collection section
    const titheSection = document.getElementById('tithe-collection');
    if (titheSection) {
        titheSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Tithe Collection';
    }

    // Load tithe data
    loadTitheData();
}

function showFinancialMain() {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show financial section
    const financialSection = document.getElementById('financial');
    if (financialSection) {
        financialSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Financial Management';
    }

    // Update navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-section') === 'financial') {
            item.classList.add('active');
        }
    });
}

async function loadTitheData() {
    try {
        const response = await fetch('api/tithe.php');
        const data = await response.json();

        if (data.success) {
            // Store all data globally for filtering
            allTitheData = data.data;
            filteredTitheData = [...allTitheData];
            
            displayTitheCollections(filteredTitheData);
            updateTitheMonthlyTotal(data.monthly_total);
        } else {
            console.error('API returned error:', data.error);
            displayTitheError('Failed to load tithe collections: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading tithe data:', error);
        displayTitheError('Error loading tithe collections: ' + error.message);
    }
}

function displayTitheCollections(collections) {
    const tableBody = document.getElementById('titheTableBody');
    if (!tableBody) return;

    if (collections.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="no-data">No tithe payments found for this month</td></tr>';
        return;
    }

    tableBody.innerHTML = collections.map(collection => `
        <tr>
            <td>${formatDate(collection.service_date)}</td>
            <td>${collection.member_name || collection.donor_name || '-'}</td>
            <td>${formatCurrency(collection.amount)}</td>
            <td>${collection.usher || '-'}</td>
            <td>${collection.notes || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewTitheCollection(${collection.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editTitheCollection(${collection.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteTitheCollection(${collection.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displayTitheError(message) {
    const tableBody = document.getElementById('titheTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="6" class="no-data">${message}</td></tr>`;
    }
}

function updateTitheMonthlyTotal(total) {
    const totalElement = document.getElementById('titheMonthlyTotal');
    if (totalElement) {
        totalElement.textContent = formatCurrency(total);
    }
}

async function showAddTitheModal() {
    // First load members for the dropdown
    const members = await loadMembersForTithe();
    
    const membersOptions = members.map(member => 
        `<option value="${member.id}">${member.name}</option>`
    ).join('');
    
    const modalHtml = `
        <div class="modal-overlay" id="addTitheModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Tithe Payment</h3>
                    <button class="modal-close" onclick="closeAddTitheModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addTitheForm">
                        <div class="form-group">
                            <label for="titheServiceDate">Service Date *</label>
                            <input type="date" id="titheServiceDate" name="service_date" required>
                        </div>
                        <div class="form-group">
                            <label for="titheMember">Member Name *</label>
                            <select id="titheMember" name="member_id" required>
                                <option value="">Select Member</option>
                                ${membersOptions}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="titheAmount">Amount Paid *</label>
                            <input type="number" id="titheAmount" name="amount" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label for="titheUsher">Usher</label>
                            <input type="text" id="titheUsher" name="usher" placeholder="Enter usher name">
                        </div>
                        <div class="form-group">
                            <label for="titheNotes">Notes</label>
                            <textarea id="titheNotes" name="notes" rows="3" placeholder="Enter any additional notes"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddTitheModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveTitheCollection()">Add Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('titheServiceDate').value = today;
}

async function loadMembersForTithe() {
    try {
        const response = await fetch('api/members.php');
        const data = await response.json();
        return data.success ? data.data : [];
    } catch (error) {
        console.error('Error loading members:', error);
        return [];
    }
}

function closeAddTitheModal() {
    const modal = document.getElementById('addTitheModal');
    if (modal) {
        modal.remove();
    }
}

async function saveTitheCollection() {
    const form = document.getElementById('addTitheForm');
    const formData = new FormData(form);
    
    // Get member name from the selected option
    const memberSelect = document.getElementById('titheMember');
    const selectedMemberName = memberSelect.options[memberSelect.selectedIndex].text;
    
    const collectionData = {
        service_date: formData.get('service_date'),
        member_name: selectedMemberName,
        amount: parseFloat(formData.get('amount')),
        usher: formData.get('usher').trim() || null,
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/tithe.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(collectionData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Tithe payment added successfully!');
            closeAddTitheModal();
            loadTitheData(); // This will refresh both allTitheData and filteredTitheData
        } else {
            alert('Error adding payment: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding tithe payment:', error);
        alert('Error adding payment. Please try again.');
    }
}

async function viewTitheCollection(collectionId) {
    try {
        const response = await fetch(`api/tithe.php?id=${collectionId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const collection = data.data[0];
            showTitheViewModal(collection);
        } else {
            alert('Error loading tithe collection details');
        }
    } catch (error) {
        console.error('Error viewing tithe collection:', error);
        alert('Error loading tithe collection details');
    }
}
function showTitheViewModal(collection) {
    const modalHtml = `
        <div class="modal-overlay" id="viewTitheModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Tithe Payment</h3>
                    <button class="modal-close" onclick="closeViewTitheModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Service Date:</label>
                            <span>${formatDate(collection.service_date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Member Name:</label>
                            <span>${collection.member_name || collection.donor_name || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Amount Paid:</label>
                            <span class="amount">${formatCurrency(collection.amount)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Usher:</label>
                            <span>${collection.usher || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Notes:</label>
                            <span>${collection.notes || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge paid">Paid</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(collection.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewTitheModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editTitheCollection(${collection.id})">Edit Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewTitheModal() {
    const modal = document.getElementById('viewTitheModal');
    if (modal) {
        modal.remove();
    }
}

async function editTitheCollection(collectionId) {
    try {
        const response = await fetch(`api/tithe.php?id=${collectionId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const collection = data.data[0];
            showTitheEditModal(collection);
        } else {
            alert('Error loading tithe collection details');
        }
    } catch (error) {
        console.error('Error editing tithe collection:', error);
        alert('Error loading tithe collection details');
    }
}

async function showTitheEditModal(collection) {
    // Load members for the dropdown
    const members = await loadMembersForTithe();
    
    const membersOptions = members.map(member => 
        `<option value="${member.id}" ${member.name === collection.member_name ? 'selected' : ''}>${member.name}</option>`
    ).join('');
    
    const modalHtml = `
        <div class="modal-overlay" id="editTitheModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Tithe Payment</h3>
                    <button class="modal-close" onclick="closeEditTitheModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editTitheForm">
                        <input type="hidden" id="editTitheId" value="${collection.id}">
                        <div class="form-group">
                            <label for="editTitheServiceDate">Service Date *</label>
                            <input type="date" id="editTitheServiceDate" name="service_date" value="${collection.service_date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editTitheMember">Member Name *</label>
                            <select id="editTitheMember" name="member_id" required>
                                <option value="">Select Member</option>
                                ${membersOptions}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editTitheAmount">Amount Paid *</label>
                            <input type="number" id="editTitheAmount" name="amount" step="0.01" min="0" value="${collection.amount}" required>
                        </div>
                        <div class="form-group">
                            <label for="editTitheUsher">Usher</label>
                            <input type="text" id="editTitheUsher" name="usher" value="${collection.usher || ''}" placeholder="Enter usher name">
                        </div>
                        <div class="form-group">
                            <label for="editTitheNotes">Notes</label>
                            <textarea id="editTitheNotes" name="notes" rows="3" placeholder="Enter any additional notes">${collection.notes || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditTitheModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateTitheCollection()">Update Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditTitheModal() {
    const modal = document.getElementById('editTitheModal');
    if (modal) {
        modal.remove();
    }
}

async function updateTitheCollection() {
    const form = document.getElementById('editTitheForm');
    const formData = new FormData(form);
    const collectionId = document.getElementById('editTitheId').value;
    
    // Get member name from the selected option
    const memberSelect = document.getElementById('editTitheMember');
    const selectedMemberName = memberSelect.options[memberSelect.selectedIndex].text;
    
    const collectionData = {
        id: collectionId,
        service_date: formData.get('service_date'),
        member_name: selectedMemberName,
        amount: parseFloat(formData.get('amount')),
        usher: formData.get('usher').trim() || null,
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/tithe.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(collectionData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Tithe payment updated successfully!');
            closeEditTitheModal();
            loadTitheData(); // This will refresh both allTitheData and filteredTitheData
        } else {
            alert('Error updating payment: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating tithe payment:', error);
        alert('Error updating payment. Please try again.');
    }
}

async function deleteTitheCollection(collectionId) {
    if (confirm('Are you sure you want to delete this tithe payment? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/tithe.php?id=${collectionId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (data.success) {
                alert('Tithe payment deleted successfully');
                loadTitheData(); // This will refresh both allTitheData and filteredTitheData
            } else {
                alert('Error deleting payment: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting tithe payment:', error);
            alert('Error deleting payment');
        }
    }
}

async function exportTitheData() {
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredTitheData.length > 0 ? filteredTitheData : allTitheData;
        
        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }
        
        const csv = convertTitheToCSV(dataToExport);
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tithe_collections_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert('Tithe collections exported successfully!');
    } catch (error) {
        console.error('Error exporting tithe data:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertTitheToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = ['Service Date', 'Member Name', 'Amount Paid', 'Usher', 'Notes'];
    const csvRows = [headers.join(',')];
    
    data.forEach(collection => {
        const row = [
            `"${collection.service_date || ''}"`,
            `"${collection.member_name || collection.donor_name || ''}"`,
            `"${collection.amount || ''}"`,
            `"${collection.usher || ''}"`,
            `"${collection.notes || ''}"`
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}

// Global variables for tithe filtering
let allTitheData = [];
let filteredTitheData = [];

// Global variables for offering filtering
let allOfferingData = [];
let filteredOfferingData = [];

// Global variables for dues filtering
let allDuesData = [];
let filteredDuesData = [];

// Tithe filtering functions
function filterTitheData() {
    const searchTerm = document.getElementById('titheSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('titheDateFrom').value;
    const dateTo = document.getElementById('titheDateTo').value;
    
    filteredTitheData = allTitheData.filter(collection => {
        // Search filter
        const matchesSearch = !searchTerm || 
            (collection.member_name && collection.member_name.toLowerCase().includes(searchTerm)) ||
            (collection.donor_name && collection.donor_name.toLowerCase().includes(searchTerm));
        
        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const collectionDate = new Date(collection.service_date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && collectionDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && collectionDate <= toDate;
            }
        }
        
        return matchesSearch && matchesDate;
    });
    
    displayTitheCollections(filteredTitheData);
    updateTitheMonthlyTotal(calculateFilteredTotal());
}

function clearTitheFilters() {
    document.getElementById('titheSearchInput').value = '';
    document.getElementById('titheDateFrom').value = '';
    document.getElementById('titheDateTo').value = '';
    
    // Show all data
    filteredTitheData = [...allTitheData];
    displayTitheCollections(filteredTitheData);
    updateTitheMonthlyTotal(calculateFilteredTotal());
}

function calculateFilteredTotal() {
    return filteredTitheData.reduce((total, collection) => total + parseFloat(collection.amount), 0);
}

// Offering Collection Functions
function showOfferingCollection() {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show offering collection section
    const offeringSection = document.getElementById('offering-collection');
    if (offeringSection) {
        offeringSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Offering Collection';
    }

    // Load offering data
    loadOfferingData();
}

async function loadOfferingData() {
    try {
        const response = await fetch('api/offering.php?t=' + Date.now());
        
        // Check if response is ok
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Get response text first to debug
        const responseText = await response.text();
        console.log('Raw response:', responseText);
        
        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response was not valid JSON:', responseText);
            displayOfferingError('Server returned invalid data. Please check the console for details.');
            return;
        }

        if (data.success) {
            // Store all data globally for filtering
            allOfferingData = data.data;
            filteredOfferingData = [...allOfferingData];
            
            displayOfferingCollections(filteredOfferingData);
            updateOfferingMonthlyTotal(data.monthly_total);
        } else {
            console.error('API returned error:', data.error);
            displayOfferingError('Failed to load offering collections: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading offering data:', error);
        displayOfferingError('Error loading offering collections: ' + error.message);
    }
}

function displayOfferingCollections(collections) {
    const tableBody = document.getElementById('offeringTableBody');
    if (!tableBody) return;

    if (collections.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="no-data">No offering collections found for this month</td></tr>';
        return;
    }

    tableBody.innerHTML = collections.map(collection => `
        <tr>
            <td>${formatDate(collection.service_date)}</td>
            <td>${formatCurrency(collection.amount)}</td>
            <td>${collection.usher || '-'}</td>
            <td>${collection.notes || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewOfferingCollection(${collection.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editOfferingCollection(${collection.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteOfferingCollection(${collection.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displayOfferingError(message) {
    const tableBody = document.getElementById('offeringTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="5" class="no-data">${message}</td></tr>`;
    }
}

function updateOfferingMonthlyTotal(total) {
    const totalElement = document.getElementById('offeringMonthlyTotal');
    if (totalElement) {
        totalElement.textContent = formatCurrency(total);
    }
}

// Offering filtering functions
function filterOfferingData() {
    const searchTerm = document.getElementById('offeringSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('offeringDateFrom').value;
    const dateTo = document.getElementById('offeringDateTo').value;
    
    filteredOfferingData = allOfferingData.filter(collection => {
        // Search filter
        const matchesSearch = !searchTerm || 
            (collection.usher && collection.usher.toLowerCase().includes(searchTerm)) ||
            (collection.notes && collection.notes.toLowerCase().includes(searchTerm));
        
        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const collectionDate = new Date(collection.service_date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && collectionDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && collectionDate <= toDate;
            }
        }
        
        return matchesSearch && matchesDate;
    });
    
    displayOfferingCollections(filteredOfferingData);
    updateOfferingMonthlyTotal(calculateFilteredOfferingTotal());
}

function clearOfferingFilters() {
    document.getElementById('offeringSearchInput').value = '';
    document.getElementById('offeringDateFrom').value = '';
    document.getElementById('offeringDateTo').value = '';
    
    // Show all data
    filteredOfferingData = [...allOfferingData];
    displayOfferingCollections(filteredOfferingData);
    updateOfferingMonthlyTotal(calculateFilteredOfferingTotal());
}

function calculateFilteredOfferingTotal() {
    return filteredOfferingData.reduce((total, collection) => total + parseFloat(collection.amount), 0);
}

// Offering CRUD Functions
function showAddOfferingModal() {
    const modalHtml = `
        <div class="modal-overlay" id="addOfferingModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Offering Collection</h3>
                    <button class="modal-close" onclick="closeAddOfferingModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addOfferingForm">
                        <div class="form-group">
                            <label for="offeringServiceDate">Service Date *</label>
                            <input type="date" id="offeringServiceDate" name="service_date" required>
                        </div>
                        <div class="form-group">
                            <label for="offeringAmount">Amount Collected *</label>
                            <input type="number" id="offeringAmount" name="amount" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label for="offeringUsher">Usher</label>
                            <input type="text" id="offeringUsher" name="usher" placeholder="Enter usher name">
                        </div>
                        <div class="form-group">
                            <label for="offeringNotes">Notes</label>
                            <textarea id="offeringNotes" name="notes" rows="3" placeholder="Enter any additional notes"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddOfferingModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveOfferingCollection()">Add Collection</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('offeringServiceDate').value = today;
}

function closeAddOfferingModal() {
    const modal = document.getElementById('addOfferingModal');
    if (modal) {
        modal.remove();
    }
}

async function saveOfferingCollection() {
    const form = document.getElementById('addOfferingForm');
    const formData = new FormData(form);
    
    const collectionData = {
        service_date: formData.get('service_date'),
        amount: parseFloat(formData.get('amount')),
        usher: formData.get('usher').trim() || null,
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/offering.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(collectionData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Offering collection added successfully!');
            closeAddOfferingModal();
            loadOfferingData();
        } else {
            alert('Error adding collection: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding offering payment:', error);
        alert('Error adding payment. Please try again.');
    }
}

async function viewOfferingCollection(collectionId) {
    try {
        const response = await fetch(`api/offering.php?id=${collectionId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const collection = data.data[0];
            showOfferingViewModal(collection);
        } else {
            alert('Error loading offering collection details');
        }
    } catch (error) {
        console.error('Error viewing offering collection:', error);
        alert('Error loading offering collection details');
    }
}

function showOfferingViewModal(collection) {
    const modalHtml = `
        <div class="modal-overlay" id="viewOfferingModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Offering Collection</h3>
                    <button class="modal-close" onclick="closeViewOfferingModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Service Date:</label>
                            <span>${formatDate(collection.service_date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Amount Collected:</label>
                            <span class="amount">${formatCurrency(collection.amount)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Usher:</label>
                            <span>${collection.usher || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Notes:</label>
                            <span>${collection.notes || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge paid">Paid</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(collection.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewOfferingModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editOfferingCollection(${collection.id})">Edit Collection</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewOfferingModal() {
    const modal = document.getElementById('viewOfferingModal');
    if (modal) {
        modal.remove();
    }
}

async function editOfferingCollection(collectionId) {
    try {
        const response = await fetch(`api/offering.php?id=${collectionId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const collection = data.data[0];
            showOfferingEditModal(collection);
        } else {
            alert('Error loading offering collection details');
        }
    } catch (error) {
        console.error('Error editing offering collection:', error);
        alert('Error loading offering collection details');
    }
}

function showOfferingEditModal(collection) {
    const modalHtml = `
        <div class="modal-overlay" id="editOfferingModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Offering Collection</h3>
                    <button class="modal-close" onclick="closeEditOfferingModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editOfferingForm">
                        <input type="hidden" id="editOfferingId" value="${collection.id}">
                        <div class="form-group">
                            <label for="editOfferingServiceDate">Service Date *</label>
                            <input type="date" id="editOfferingServiceDate" name="service_date" value="${collection.service_date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editOfferingAmount">Amount Collected *</label>
                            <input type="number" id="editOfferingAmount" name="amount" step="0.01" min="0" value="${collection.amount}" required>
                        </div>
                        <div class="form-group">
                            <label for="editOfferingUsher">Usher</label>
                            <input type="text" id="editOfferingUsher" name="usher" value="${collection.usher || ''}" placeholder="Enter usher name">
                        </div>
                        <div class="form-group">
                            <label for="editOfferingNotes">Notes</label>
                            <textarea id="editOfferingNotes" name="notes" rows="3" placeholder="Enter any additional notes">${collection.notes || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditOfferingModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateOfferingCollection()">Update Collection</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditOfferingModal() {
    const modal = document.getElementById('editOfferingModal');
    if (modal) {
        modal.remove();
    }
}

async function updateOfferingCollection() {
    const form = document.getElementById('editOfferingForm');
    const formData = new FormData(form);
    const collectionId = document.getElementById('editOfferingId').value;
    
    const collectionData = {
        id: collectionId,
        service_date: formData.get('service_date'),
        amount: parseFloat(formData.get('amount')),
        usher: formData.get('usher').trim() || null,
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/offering.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(collectionData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Offering collection updated successfully!');
            closeEditOfferingModal();
            loadOfferingData();
        } else {
            alert('Error updating collection: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating offering payment:', error);
        alert('Error updating payment. Please try again.');
    }
}

async function deleteOfferingCollection(collectionId) {
    if (confirm('Are you sure you want to delete this offering collection? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/offering.php?id=${collectionId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (data.success) {
                alert('Offering collection deleted successfully');
                loadOfferingData();
            } else {
                alert('Error deleting collection: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting offering collection:', error);
            alert('Error deleting collection');
        }
    }
}

async function exportOfferingData() {
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredOfferingData.length > 0 ? filteredOfferingData : allOfferingData;
        
        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }
        
        const csv = convertOfferingToCSV(dataToExport);
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `offering_collections_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert('Offering collections exported successfully!');
    } catch (error) {
        console.error('Error exporting offering data:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertOfferingToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = ['Service Date', 'Amount Collected', 'Usher', 'Notes'];
    const csvRows = [headers.join(',')];
    
    data.forEach(collection => {
        const row = [
            `"${collection.service_date || ''}"`,
            `"${collection.amount || ''}"`,
            `"${collection.usher || ''}"`,
            `"${collection.notes || ''}"`
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}
// Dues Collection Functions
function showDuesCollection() {
    console.log('showDuesCollection called');
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show dues collection section
    const duesSection = document.getElementById('dues-collection');
    console.log('Dues section found:', duesSection);
    if (duesSection) {
        duesSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Dues Collection';
    }

    // Load dues data
    loadDuesData();
}

async function loadDuesData() {
    try {
        const response = await fetch('api/dues.php?t=' + Date.now());
        
        // Check if response is ok
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Get response text first to debug
        const responseText = await response.text();
        console.log('Raw dues response:', responseText);
        
        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response was not valid JSON:', responseText);
            displayDuesError('Server returned invalid data. Please check the console for details.');
            return;
        }

        if (data.success) {
            // Store all data globally for filtering
            allDuesData = data.data;
            filteredDuesData = [...allDuesData];
            
            displayDuesCollections(filteredDuesData);
            updateDuesMonthlyTotal(data.monthly_total);
            updateDuesPaymentCount(data.payment_count);
        } else {
            console.error('API returned error:', data.error);
            displayDuesError('Failed to load dues payments: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading dues data:', error);
        displayDuesError('Error loading dues payments: ' + error.message);
    }
}

function displayDuesCollections(payments) {
    const tableBody = document.getElementById('duesTableBody');
    if (!tableBody) return;

    if (payments.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="no-data">No dues payments found for this month</td></tr>';
        return;
    }

    tableBody.innerHTML = payments.map(payment => `
        <tr>
            <td>${payment.member_name || payment.donor_name || '-'}</td>
            <td>${formatCurrency(payment.amount)}</td>
            <td>${formatDate(payment.payment_date || payment.service_date)}</td>
            <td>${payment.payment_method || '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewDuesPayment(${payment.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editDuesPayment(${payment.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteDuesPayment(${payment.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="action-btn print" onclick="printDuesReceipt(${payment.id})" title="Print Receipt">
                        <span style="font-weight:bold;">🖨️ Print Receipt</span>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displayDuesError(message) {
    const tableBody = document.getElementById('duesTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="5" class="no-data">${message}</td></tr>`;
    }
}

function updateDuesMonthlyTotal(total) {
    const totalElement = document.getElementById('duesMonthlyTotal');
    if (totalElement) {
        totalElement.textContent = formatCurrency(total);
    }
}

function updateDuesPaymentCount(count) {
    const countElement = document.getElementById('duesPaymentCount');
    if (countElement) {
        countElement.textContent = `(${count} payments received)`;
    }
}

// Dues filtering functions
function filterDuesData() {
    const searchTerm = document.getElementById('duesSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('duesDateFrom').value;
    const dateTo = document.getElementById('duesDateTo').value;
    
    filteredDuesData = allDuesData.filter(payment => {
        // Search filter
        const matchesSearch = !searchTerm || 
            (payment.member_name && payment.member_name.toLowerCase().includes(searchTerm)) ||
            (payment.donor_name && payment.donor_name.toLowerCase().includes(searchTerm)) ||
            (payment.payment_method && payment.payment_method.toLowerCase().includes(searchTerm));
        
        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const paymentDate = new Date(payment.payment_date || payment.service_date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && paymentDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && paymentDate <= toDate;
            }
        }
        
        return matchesSearch && matchesDate;
    });
    
    displayDuesCollections(filteredDuesData);
    updateDuesMonthlyTotal(calculateFilteredDuesTotal());
    updateDuesPaymentCount(filteredDuesData.length);
}

function clearDuesFilters() {
    document.getElementById('duesSearchInput').value = '';
    document.getElementById('duesDateFrom').value = '';
    document.getElementById('duesDateTo').value = '';
    
    // Show all data
    filteredDuesData = [...allDuesData];
    displayDuesCollections(filteredDuesData);
    updateDuesMonthlyTotal(calculateFilteredDuesTotal());
    updateDuesPaymentCount(filteredDuesData.length);
}

function calculateFilteredDuesTotal() {
    return filteredDuesData.reduce((total, payment) => total + parseFloat(payment.amount), 0);
}

// Dues CRUD Functions
async function showAddDuesModal() {
    console.log('showAddDuesModal called');
    // First load members for the dropdown
    const members = await loadMembersForDues();
    console.log('Members loaded:', members);
    
    const membersOptions = members.map(member => 
        `<option value="${member.id}">${member.name}</option>`
    ).join('');
    
    const modalHtml = `
        <div class="modal-overlay" id="addDuesModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Dues Payment</h3>
                    <button class="modal-close" onclick="closeAddDuesModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addDuesForm">
                        <div class="form-group">
                            <label for="duesMember">Member Name *</label>
                            <select id="duesMember" name="member_id" required>
                                <option value="">Select Member</option>
                                ${membersOptions}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="duesAmount">Amount *</label>
                            <input type="number" id="duesAmount" name="amount" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label for="duesDate">Payment Date *</label>
                            <input type="date" id="duesDate" name="payment_date" required>
                        </div>
                        <div class="form-group">
                            <label for="duesMethod">Payment Method *</label>
                            <select id="duesMethod" name="payment_method" required>
                                <option value="">Select Method</option>
                                <option value="Cash">Cash</option>
                                <option value="Check">Check</option>
                                <option value="Online">Online</option>
                                <option value="Bank Transfer">Bank Transfer</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="duesNotes">Notes</label>
                            <textarea id="duesNotes" name="notes" rows="3" placeholder="Enter any additional notes"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddDuesModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveDuesPayment()">Add Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('duesDate').value = today;
    
    // Debug: Check if modal was created
    const modal = document.getElementById('addDuesModal');
    console.log('Modal created:', modal);
    if (modal) {
        console.log('Modal visible:', modal.style.display);
        console.log('Modal z-index:', window.getComputedStyle(modal).zIndex);
    }
}

async function loadMembersForDues() {
    try {
        const response = await fetch('api/members.php');
        const data = await response.json();
        return data.success ? data.data : [];
    } catch (error) {
        console.error('Error loading members:', error);
        return [];
    }
}

function closeAddDuesModal() {
    const modal = document.getElementById('addDuesModal');
    if (modal) {
        modal.remove();
    }
}

async function saveDuesPayment() {
    const form = document.getElementById('addDuesForm');
    const formData = new FormData(form);
    
    // Get member name from the selected option
    const memberSelect = document.getElementById('duesMember');
    const selectedMemberName = memberSelect.options[memberSelect.selectedIndex].text;
    
    const paymentData = {
        member_name: selectedMemberName,
        amount: parseFloat(formData.get('amount')),
        payment_date: formData.get('payment_date'),
        payment_method: formData.get('payment_method'),
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/dues.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(paymentData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Dues payment added successfully!');
            closeAddDuesModal();
            loadDuesData();
        } else {
            alert('Error adding payment: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding dues payment:', error);
        alert('Error adding payment. Please try again.');
    }
}

async function viewDuesPayment(paymentId) {
    try {
        const response = await fetch(`api/dues.php?id=${paymentId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const payment = data.data[0];
            showDuesViewModal(payment);
        } else {
            alert('Error loading dues payment details');
        }
    } catch (error) {
        console.error('Error viewing dues payment:', error);
        alert('Error loading dues payment details');
    }
}

function showDuesViewModal(payment) {
    const modalHtml = `
        <div class="modal-overlay" id="viewDuesModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Dues Payment</h3>
                    <button class="modal-close" onclick="closeViewDuesModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Member Name:</label>
                            <span>${payment.member_name || payment.donor_name || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Amount:</label>
                            <span class="amount">${formatCurrency(payment.amount)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Payment Date:</label>
                            <span>${formatDate(payment.payment_date || payment.service_date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Payment Method:</label>
                            <span>${payment.payment_method || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Notes:</label>
                            <span>${payment.notes || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge paid">Paid</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(payment.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewDuesModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editDuesPayment(${payment.id})">Edit Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewDuesModal() {
    const modal = document.getElementById('viewDuesModal');
    if (modal) {
        modal.remove();
    }
}

async function editDuesPayment(paymentId) {
    try {
        const response = await fetch(`api/dues.php?id=${paymentId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const payment = data.data[0];
            showDuesEditModal(payment);
        } else {
            alert('Error loading dues payment details');
        }
    } catch (error) {
        console.error('Error editing dues payment:', error);
        alert('Error loading dues payment details');
    }
}

async function showDuesEditModal(payment) {
    // Load members for the dropdown
    const members = await loadMembersForDues();
    
    const membersOptions = members.map(member => 
        `<option value="${member.id}" ${member.name === payment.member_name ? 'selected' : ''}>${member.name}</option>`
    ).join('');
    
    const modalHtml = `
        <div class="modal-overlay" id="editDuesModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Dues Payment</h3>
                    <button class="modal-close" onclick="closeEditDuesModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editDuesForm">
                        <input type="hidden" id="editDuesId" value="${payment.id}">
                        <div class="form-group">
                            <label for="editDuesMember">Member Name *</label>
                            <select id="editDuesMember" name="member_id" required>
                                <option value="">Select Member</option>
                                ${membersOptions}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editDuesAmount">Amount *</label>
                            <input type="number" id="editDuesAmount" name="amount" step="0.01" min="0" value="${payment.amount}" required>
                        </div>
                        <div class="form-group">
                            <label for="editDuesDate">Payment Date *</label>
                            <input type="date" id="editDuesDate" name="payment_date" value="${payment.payment_date || payment.service_date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editDuesMethod">Payment Method *</label>
                            <select id="editDuesMethod" name="payment_method" required>
                                <option value="">Select Method</option>
                                <option value="Cash" ${payment.payment_method === 'Cash' ? 'selected' : ''}>Cash</option>
                                <option value="Check" ${payment.payment_method === 'Check' ? 'selected' : ''}>Check</option>
                                <option value="Online" ${payment.payment_method === 'Online' ? 'selected' : ''}>Online</option>
                                <option value="Bank Transfer" ${payment.payment_method === 'Bank Transfer' ? 'selected' : ''}>Bank Transfer</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editDuesNotes">Notes</label>
                            <textarea id="editDuesNotes" name="notes" rows="3" placeholder="Enter any additional notes">${payment.notes || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditDuesModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateDuesPayment()">Update Payment</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditDuesModal() {
    const modal = document.getElementById('editDuesModal');
    if (modal) {
        modal.remove();
    }
}

async function updateDuesPayment() {
    const form = document.getElementById('editDuesForm');
    const formData = new FormData(form);
    const paymentId = document.getElementById('editDuesId').value;
    
    // Get member name from the selected option
    const memberSelect = document.getElementById('editDuesMember');
    const selectedMemberName = memberSelect.options[memberSelect.selectedIndex].text;
    
    const paymentData = {
        id: paymentId,
        member_name: selectedMemberName,
        amount: parseFloat(formData.get('amount')),
        payment_date: formData.get('payment_date'),
        payment_method: formData.get('payment_method'),
        notes: formData.get('notes').trim() || null
    };
    
    try {
        const response = await fetch('api/dues.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(paymentData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Dues payment updated successfully!');
            closeEditDuesModal();
            loadDuesData();
        } else {
            alert('Error updating payment: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating dues payment:', error);
        alert('Error updating payment. Please try again.');
    }
}

async function deleteDuesPayment(paymentId) {
    if (confirm('Are you sure you want to delete this dues payment? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/dues.php?id=${paymentId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            
            if (data.success) {
                alert('Dues payment deleted successfully');
                loadDuesData();
            } else {
                alert('Error deleting payment: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting dues payment:', error);
            alert('Error deleting payment');
        }
    }
}

// Print Dues Receipt Function
async function printDuesReceipt(paymentId) {
    try {
        const response = await fetch(`api/dues.php?id=${paymentId}`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const payment = data.data[0];
            showDuesReceiptModal(payment);
        } else {
            alert('Error loading dues payment details');
        }
    } catch (error) {
        console.error('Error printing dues receipt:', error);
        alert('Error loading dues payment details');
    }
}

// Show Dues Receipt Modal
function showDuesReceiptModal(payment) {
    // Generate a unique receipt number
    const receiptNumber = `DUES-${String(payment.id).padStart(6, '0')}`;
    const printDate = new Date().toLocaleString();
    
    const modalHtml = `
        <div class="modal-overlay" id="duesReceiptModal">
            <div class="modal-content receipt-modal-content" id="duesReceiptContent">
                <div class="modal-header">
                    <h3>Dues Payment Receipt</h3>
                    <button class="modal-close" onclick="closeDuesReceiptModal()">&times;</button>
                </div>
                <div class="modal-body receipt-body">
                    <div class="receipt-header">
                        <h2>Church Management System</h2>
                        <p>Dues Payment Receipt</p>
                    </div>
                    <div class="receipt-details">
                        <div><strong>Receipt No:</strong> ${receiptNumber}</div>
                        <div><strong>Member Name:</strong> ${payment.member_name || payment.donor_name || '-'}</div>
                        <div><strong>Amount:</strong> ${formatCurrency(payment.amount)}</div>
                        <div><strong>Payment Date:</strong> ${formatDate(payment.payment_date || payment.service_date)}</div>
                        <div><strong>Payment Method:</strong> ${payment.payment_method || '-'}</div>
                        <div><strong>Notes:</strong> ${payment.notes || '-'}</div>
                        <div><strong>Status:</strong> ${payment.status || 'Paid'}</div>
                        <div><strong>Issued At:</strong> ${printDate}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeDuesReceiptModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="printReceiptContent()">Print Receipt</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

// Close Dues Receipt Modal
function closeDuesReceiptModal() {
    const modal = document.getElementById('duesReceiptModal');
    if (modal) {
        modal.remove();
    }
}

// Print Receipt Content
function printReceiptContent() {
    const printContents = document.getElementById('duesReceiptContent').innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
}

async function exportDuesData() {
    console.log('exportDuesData called');
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredDuesData.length > 0 ? filteredDuesData : allDuesData;
        console.log('Data to export:', dataToExport);
        
        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }
        
        const csv = convertDuesToCSV(dataToExport);
        console.log('CSV data:', csv);

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dues_payments_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('Dues payments exported successfully!');
    } catch (error) {
        console.error('Error exporting dues data:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertDuesToCSV(data) {
    if (data.length === 0) return '';
    
    const headers = ['Member Name', 'Amount', 'Payment Date', 'Payment Method', 'Notes'];
    const csvRows = [headers.join(',')];
    
    data.forEach(payment => {
        const row = [
            `"${payment.member_name || payment.donor_name || ''}"`,
            `"${payment.amount || ''}"`,
            `"${payment.payment_date || payment.service_date || ''}"`,
            `"${payment.payment_method || ''}"`,
            `"${payment.notes || ''}"`
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Initialize the church management system
    window.churchSystem = new ChurchManagementSystem();
    
    // Load initial data with a small delay to ensure DOM is ready
    setTimeout(() => {
        if (window.churchSystem) {
            window.churchSystem.loadDashboardData();
        }
    }, 500);
});

// Global variables for special giving filtering
let allSpecialData = [];
let filteredSpecialData = [];

// Special Giving Functions
function showSpecialGiving() {
    console.log('showSpecialGiving called');
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show special giving section
    const specialSection = document.getElementById('special-giving');
    console.log('Special section found:', specialSection);
    if (specialSection) {
        specialSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Special Giving & Donations';
    }

    // Load special giving data
    loadSpecialData();
}

async function loadSpecialData() {
    try {
        const response = await fetch('api/special.php?t=' + Date.now());

        // Check if response is ok
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Get response text first to debug
        const responseText = await response.text();
        console.log('Raw special response:', responseText);

        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response was not valid JSON:', responseText);
            displaySpecialError('Server returned invalid data. Please check the console for details.');
            return;
        }

        if (data.success) {
            // Store all data globally for filtering
            allSpecialData = data.data;
            filteredSpecialData = [...allSpecialData];

            displaySpecialGivings(filteredSpecialData);
            updateSpecialMonthlyTotal(data.monthly_total);
            updateSpecialGiftCount(data.gift_count);
            updateSpecialBreakdown(data.breakdown);
        } else {
            console.error('API returned error:', data.error);
            displaySpecialError('Failed to load special giving data: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading special data:', error);
        displaySpecialError('Error loading special giving data: ' + error.message);
    }
}

function displaySpecialGivings(givings) {
    const tableBody = document.getElementById('specialTableBody');
    if (!tableBody) return;

    if (givings.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="no-data">No special giving found for this month</td></tr>';
        return;
    }

    tableBody.innerHTML = givings.map(giving => `
        <tr>
            <td>${giving.donor_name || '-'}</td>
            <td>${formatCurrency(giving.amount)}</td>
            <td>${giving.purpose || '-'}</td>
            <td>${formatDate(giving.payment_date || giving.service_date)}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewSpecialGiving(${giving.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editSpecialGiving(${giving.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteSpecialGiving(${giving.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displaySpecialError(message) {
    const tableBody = document.getElementById('specialTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="5" class="no-data">${message}</td></tr>`;
    }
}

function updateSpecialMonthlyTotal(total) {
    const totalElement = document.getElementById('specialMonthlyTotal');
    if (totalElement) {
        totalElement.textContent = formatCurrency(total);
    }
}

function updateSpecialGiftCount(count) {
    const countElement = document.getElementById('specialGiftCount');
    if (countElement) {
        countElement.textContent = `(${count} gifts received)`;
    }
}

function updateSpecialBreakdown(breakdown) {
    const breakdownElement = document.getElementById('specialTypeBreakdown');
    if (!breakdownElement) return;

    if (breakdown && breakdown.length > 0) {
        breakdownElement.innerHTML = breakdown.map(item => `
            <div class="type-breakdown-item">
                <span class="type-name">${item.purpose || 'Unknown'}:</span>
                <span class="type-amount">${formatCurrency(item.total)}</span>
            </div>
        `).join('');
    } else {
        breakdownElement.innerHTML = '<span class="text-muted">No breakdown available</span>';
    }
}

// Special giving filtering functions
function filterSpecialData() {
    const searchTerm = document.getElementById('specialSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('specialDateFrom').value;
    const dateTo = document.getElementById('specialDateTo').value;

    filteredSpecialData = allSpecialData.filter(giving => {
        // Search filter
        const matchesSearch = !searchTerm ||
            (giving.donor_name && giving.donor_name.toLowerCase().includes(searchTerm)) ||
            (giving.purpose && giving.purpose.toLowerCase().includes(searchTerm));

        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const givingDate = new Date(giving.payment_date || giving.service_date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && givingDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && givingDate <= toDate;
            }
        }

        return matchesSearch && matchesDate;
    });

    displaySpecialGivings(filteredSpecialData);
    updateSpecialMonthlyTotal(calculateFilteredSpecialTotal());
    updateSpecialGiftCount(filteredSpecialData.length);
}

function clearSpecialFilters() {
    document.getElementById('specialSearchInput').value = '';
    document.getElementById('specialDateFrom').value = '';
    document.getElementById('specialDateTo').value = '';

    // Show all data
    filteredSpecialData = [...allSpecialData];
    displaySpecialGivings(filteredSpecialData);
    updateSpecialMonthlyTotal(calculateFilteredSpecialTotal());
    updateSpecialGiftCount(filteredSpecialData.length);
}

function calculateFilteredSpecialTotal() {
    return filteredSpecialData.reduce((total, giving) => total + parseFloat(giving.amount), 0);
}
// Special Giving CRUD Functions
async function showAddSpecialModal() {
    console.log('showAddSpecialModal called');
    
    const modalHtml = `
        <div class="modal-overlay" id="addSpecialModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Special Gift</h3>
                    <button class="modal-close" onclick="closeAddSpecialModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addSpecialForm">
                        <div class="form-group">
                            <label for="specialDonor">Donor Name *</label>
                            <input type="text" id="specialDonor" name="donor_name" required>
                        </div>
                        <div class="form-group">
                            <label for="specialAmount">Amount *</label>
                            <input type="number" id="specialAmount" name="amount" step="0.01" min="0" required>
                        </div>
                        <div class="form-group">
                            <label for="specialPurpose">Purpose/Type *</label>
                            <select id="specialPurpose" name="purpose" required>
                                <option value="">Select Purpose</option>
                                <option value="Building Fund">Building Fund</option>
                                <option value="Missions">Missions</option>
                                <option value="Love Offering">Love Offering</option>
                                <option value="Children's Ministry">Children's Ministry</option>
                                <option value="Youth Ministry">Youth Ministry</option>
                                <option value="Worship Ministry">Worship Ministry</option>
                                <option value="Community Outreach">Community Outreach</option>
                                <option value="Emergency Fund">Emergency Fund</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="specialDate">Gift Date *</label>
                            <input type="date" id="specialDate" name="payment_date" required>
                        </div>
                        <div class="form-group">
                            <label for="specialNotes">Notes</label>
                            <textarea id="specialNotes" name="notes" rows="3" placeholder="Enter any additional notes"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddSpecialModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveSpecialGiving()">Add Gift</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('specialDate').value = today;
}

function closeAddSpecialModal() {
    const modal = document.getElementById('addSpecialModal');
    if (modal) {
        modal.remove();
    }
}

async function saveSpecialGiving() {
    const form = document.getElementById('addSpecialForm');
    const formData = new FormData(form);

    const givingData = {
        donor_name: formData.get('donor_name'),
        amount: parseFloat(formData.get('amount')),
        purpose: formData.get('purpose'),
        payment_date: formData.get('payment_date'),
        notes: formData.get('notes').trim() || null
    };

    try {
        const response = await fetch('api/special.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(givingData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Special gift added successfully!');
            closeAddSpecialModal();
            loadSpecialData();
        } else {
            alert('Error adding gift: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding special giving:', error);
        alert('Error adding gift. Please try again.');
    }
}

async function viewSpecialGiving(givingId) {
    try {
        const response = await fetch(`api/special.php?id=${givingId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const giving = data.data[0];
            showSpecialViewModal(giving);
        } else {
            alert('Error loading special giving details');
        }
    } catch (error) {
        console.error('Error viewing special giving:', error);
        alert('Error loading special giving details');
    }
}

function showSpecialViewModal(giving) {
    const modalHtml = `
        <div class="modal-overlay" id="viewSpecialModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Special Gift</h3>
                    <button class="modal-close" onclick="closeViewSpecialModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Donor Name:</label>
                            <span>${giving.donor_name || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Amount:</label>
                            <span class="amount">${formatCurrency(giving.amount)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Purpose/Type:</label>
                            <span>${giving.purpose || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Gift Date:</label>
                            <span>${formatDate(giving.payment_date || giving.service_date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Notes:</label>
                            <span>${giving.notes || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge paid">Paid</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(giving.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewSpecialModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editSpecialGiving(${giving.id})">Edit Gift</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewSpecialModal() {
    const modal = document.getElementById('viewSpecialModal');
    if (modal) {
        modal.remove();
    }
}

async function editSpecialGiving(givingId) {
    try {
        const response = await fetch(`api/special.php?id=${givingId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const giving = data.data[0];
            showSpecialEditModal(giving);
        } else {
            alert('Error loading special giving details');
        }
    } catch (error) {
        console.error('Error editing special giving:', error);
        alert('Error loading special giving details');
    }
}

async function showSpecialEditModal(giving) {
    const modalHtml = `
        <div class="modal-overlay" id="editSpecialModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Special Gift</h3>
                    <button class="modal-close" onclick="closeEditSpecialModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editSpecialForm">
                        <input type="hidden" id="editSpecialId" value="${giving.id}">
                        <div class="form-group">
                            <label for="editSpecialDonor">Donor Name *</label>
                            <input type="text" id="editSpecialDonor" name="donor_name" value="${giving.donor_name || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialAmount">Amount *</label>
                            <input type="number" id="editSpecialAmount" name="amount" step="0.01" min="0" value="${giving.amount}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialPurpose">Purpose/Type *</label>
                            <select id="editSpecialPurpose" name="purpose" required>
                                <option value="">Select Purpose</option>
                                <option value="Building Fund" ${giving.purpose === 'Building Fund' ? 'selected' : ''}>Building Fund</option>
                                <option value="Missions" ${giving.purpose === 'Missions' ? 'selected' : ''}>Missions</option>
                                <option value="Love Offering" ${giving.purpose === 'Love Offering' ? 'selected' : ''}>Love Offering</option>
                                <option value="Children's Ministry" ${giving.purpose === 'Children\'s Ministry' ? 'selected' : ''}>Children's Ministry</option>
                                <option value="Youth Ministry" ${giving.purpose === 'Youth Ministry' ? 'selected' : ''}>Youth Ministry</option>
                                <option value="Worship Ministry" ${giving.purpose === 'Worship Ministry' ? 'selected' : ''}>Worship Ministry</option>
                                <option value="Community Outreach" ${giving.purpose === 'Community Outreach' ? 'selected' : ''}>Community Outreach</option>
                                <option value="Emergency Fund" ${giving.purpose === 'Emergency Fund' ? 'selected' : ''}>Emergency Fund</option>
                                <option value="Other" ${giving.purpose === 'Other' ? 'selected' : ''}>Other</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialDate">Gift Date *</label>
                            <input type="date" id="editSpecialDate" name="payment_date" value="${giving.payment_date || giving.service_date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialNotes">Notes</label>
                            <textarea id="editSpecialNotes" name="notes" rows="3" placeholder="Enter any additional notes">${giving.notes || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditSpecialModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateSpecialGiving()">Update Gift</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditSpecialModal() {
    const modal = document.getElementById('editSpecialModal');
    if (modal) {
        modal.remove();
    }
}

async function updateSpecialGiving() {
    const form = document.getElementById('editSpecialForm');
    const formData = new FormData(form);
    const givingId = document.getElementById('editSpecialId').value;

    const givingData = {
        id: givingId,
        donor_name: formData.get('donor_name'),
        amount: parseFloat(formData.get('amount')),
        purpose: formData.get('purpose'),
        payment_date: formData.get('payment_date'),
        notes: formData.get('notes').trim() || null
    };

    try {
        const response = await fetch('api/special.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(givingData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Special gift updated successfully!');
            closeEditSpecialModal();
            loadSpecialData();
        } else {
            alert('Error updating gift: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating special giving:', error);
        alert('Error updating gift. Please try again.');
    }
}

async function deleteSpecialGiving(givingId) {
    if (confirm('Are you sure you want to delete this special gift? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/special.php?id=${givingId}`, {
                method: 'DELETE'
            });
            const data = await response.json();

            if (data.success) {
                alert('Special gift deleted successfully');
                loadSpecialData();
            } else {
                alert('Error deleting gift: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting special giving:', error);
            alert('Error deleting gift');
        }
    }
}

async function exportSpecialData() {
    console.log('exportSpecialData called');
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredSpecialData.length > 0 ? filteredSpecialData : allSpecialData;
        console.log('Data to export:', dataToExport);

        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }

        const csv = convertSpecialToCSV(dataToExport);
        console.log('CSV data:', csv);

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `special_giving_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('Special giving data exported successfully!');
    } catch (error) {
        console.error('Error exporting special data:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertSpecialToCSV(data) {
    if (data.length === 0) return '';

    const headers = ['Donor Name', 'Amount', 'Purpose/Type', 'Gift Date', 'Notes'];
    const csvRows = [headers.join(',')];

    data.forEach(giving => {
        const row = [
            `"${giving.donor_name || ''}"`,
            `"${giving.amount || ''}"`,
            `"${giving.purpose || ''}"`,
            `"${giving.payment_date || giving.service_date || ''}"`,
            `"${giving.notes || ''}"`
        ];
        csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
}

// Event Type Navigation Function
function showEventType(type) {
    console.log('showEventType called with type:', type);
    
    if (type === 'regular') {
        showRegularServices();
    } else if (type === 'special') {
        showSpecialEvents();
    } else if (type === 'ministry') {
        showMinistryEvents();
    } else if (type === 'community') {
        showCommunityEvents();
    } else {
        alert(`Unknown event type: ${type}`);
    }
}

// Global variables for regular services filtering
let allRegularData = [];
let filteredRegularData = [];

// Regular Services Functions
function showRegularServices() {
    console.log('showRegularServices called');
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show regular services section
    const regularSection = document.getElementById('regular-services');
    console.log('Regular services section found:', regularSection);
    if (regularSection) {
        regularSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Regular Services';
    }

    // Load regular services data
    loadRegularData();
}

function showEventsMain() {
    console.log('showEventsMain called');
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show events section
    const eventsSection = document.getElementById('events');
    console.log('Events section found:', eventsSection);
    if (eventsSection) {
        eventsSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Events & Services Management';
    }
}

async function loadRegularData() {
    try {
        const response = await fetch('api/regular_services.php?t=' + Date.now());

        // Check if response is ok
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Get response text first to debug
        const responseText = await response.text();
        console.log('Raw regular services response:', responseText);

        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response was not valid JSON:', responseText);
            displayRegularError('Server returned invalid data. Please check the console for details.');
            return;
        }

        if (data.success) {
            // Store all data globally for filtering
            allRegularData = data.data;
            filteredRegularData = [...allRegularData];

            displayRegularServices(filteredRegularData);
            updateRegularCounts(data.active_count, data.total_count);
        } else {
            console.error('API returned error:', data.error);
            displayRegularError('Failed to load regular services: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading regular services data:', error);
        displayRegularError('Error loading regular services: ' + error.message);
    }
}

function displayRegularServices(services) {
    const tableBody = document.getElementById('regularTableBody');
    if (!tableBody) return;

    if (services.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="no-data">No regular services found</td></tr>';
        return;
    }

    tableBody.innerHTML = services.map(service => `
        <tr>
            <td><input type="checkbox" class="table-checkbox regular-checkbox" value="${service.id}" onchange="updateSelectedServices()"></td>
            <td>${service.name || '-'}</td>
            <td>${formatDate(service.date)}</td>
            <td>${formatTime(service.time)}</td>
            <td>${service.location || '-'}</td>
            <td><span class="status-badge ${getStatusClass(service.status)}">${service.status}</span></td>
            <td>
                <div class="quick-actions">
                    ${service.status === 'planned' ? `<button class="quick-action-btn confirm" onclick="quickUpdateStatus(${service.id}, 'confirmed')" title="Confirm Service">✓</button>` : ''}
                    ${service.status === 'confirmed' ? `<button class="quick-action-btn complete" onclick="quickUpdateStatus(${service.id}, 'completed')" title="Mark Complete">✓</button>` : ''}
                    ${service.status !== 'cancelled' ? `<button class="quick-action-btn cancel" onclick="quickUpdateStatus(${service.id}, 'cancelled')" title="Cancel Service">✗</button>` : ''}
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewRegularService(${service.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editRegularService(${service.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteRegularService(${service.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function displayRegularError(message) {
    const tableBody = document.getElementById('regularTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="6" class="no-data">${message}</td></tr>`;
    }
}

function updateRegularCounts(activeCount, totalCount) {
    const activeElement = document.getElementById('regularActiveCount');
    const totalElement = document.getElementById('regularTotalCount');
    
    if (activeElement) {
        activeElement.textContent = activeCount;
    }
    if (totalElement) {
        totalElement.textContent = `(${totalCount} total services)`;
    }
}

function getStatusClass(status) {
    switch(status) {
        case 'confirmed': return 'confirmed';
        case 'planned': return 'planned';
        case 'completed': return 'completed';
        case 'cancelled': return 'cancelled';
        default: return 'planned';
    }
}

function formatTime(timeString) {
    if (!timeString) return '-';
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// Regular services filtering functions
function filterRegularData() {
    const searchTerm = document.getElementById('regularSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('regularDateFrom').value;
    const dateTo = document.getElementById('regularDateTo').value;
    const statusFilter = document.getElementById('regularStatusFilter').value;

    filteredRegularData = allRegularData.filter(service => {
        // Search filter
        const matchesSearch = !searchTerm ||
            (service.name && service.name.toLowerCase().includes(searchTerm)) ||
            (service.location && service.location.toLowerCase().includes(searchTerm));

        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const serviceDate = new Date(service.date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && serviceDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && serviceDate <= toDate;
            }
        }

        // Status filter
        const matchesStatus = !statusFilter || service.status === statusFilter;

        return matchesSearch && matchesDate && matchesStatus;
    });

    displayRegularServices(filteredRegularData);
    updateRegularCounts(
        filteredRegularData.filter(s => s.status === 'confirmed' || s.status === 'planned').length,
        filteredRegularData.length
    );
}

function clearRegularFilters() {
    document.getElementById('regularSearchInput').value = '';
    document.getElementById('regularDateFrom').value = '';
    document.getElementById('regularDateTo').value = '';
    document.getElementById('regularStatusFilter').value = '';

    // Show all data
    filteredRegularData = [...allRegularData];
    displayRegularServices(filteredRegularData);
    updateRegularCounts(
        filteredRegularData.filter(s => s.status === 'confirmed' || s.status === 'planned').length,
        filteredRegularData.length
    );
}

// Regular Services CRUD Functions
async function showAddRegularModal() {
    console.log('showAddRegularModal called');
    
    const modalHtml = `
        <div class="modal-overlay" id="addRegularModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Regular Service</h3>
                    <button class="modal-close" onclick="closeAddRegularModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addRegularForm">
                        <div class="form-group">
                            <label for="regularName">Service Name *</label>
                            <input type="text" id="regularName" name="name" required>
                        </div>
                        <div class="form-group">
                            <label for="regularDate">Date *</label>
                            <input type="date" id="regularDate" name="date" required>
                        </div>
                        <div class="form-group">
                            <label for="regularTime">Time *</label>
                            <input type="time" id="regularTime" name="time" required>
                        </div>
                        <div class="form-group">
                            <label for="regularLocation">Location *</label>
                            <input type="text" id="regularLocation" name="location" required>
                        </div>
                        <div class="form-group">
                            <label for="regularStatus">Status *</label>
                            <select id="regularStatus" name="status" required>
                                <option value="">Select Status</option>
                                <option value="planned">Planned</option>
                                <option value="confirmed">Confirmed</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="regularDescription">Description</label>
                            <textarea id="regularDescription" name="description" rows="3" placeholder="Enter service description"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddRegularModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveRegularService()">Add Service</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Set tomorrow's date as default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('regularDate').value = tomorrow.toISOString().split('T')[0];
    
    // Set default time to 10:00 AM
    document.getElementById('regularTime').value = '10:00';
}

function closeAddRegularModal() {
    const modal = document.getElementById('addRegularModal');
    if (modal) {
        modal.remove();
    }
}

async function saveRegularService() {
    const form = document.getElementById('addRegularForm');
    const formData = new FormData(form);

    const serviceData = {
        name: formData.get('name'),
        date: formData.get('date'),
        time: formData.get('time'),
        location: formData.get('location'),
        status: formData.get('status'),
        description: formData.get('description').trim() || null
    };

    try {
        const response = await fetch('api/regular_services.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(serviceData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Regular service added successfully!');
            closeAddRegularModal();
            loadRegularData();
        } else {
            alert('Error adding service: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding regular service:', error);
        alert('Error adding service. Please try again.');
    }
}

async function viewRegularService(serviceId) {
    try {
        const response = await fetch(`api/regular_services.php?id=${serviceId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const service = data.data[0];
            showRegularViewModal(service);
        } else {
            alert('Error loading regular service details');
        }
    } catch (error) {
        console.error('Error viewing regular service:', error);
        alert('Error loading regular service details');
    }
}

function showRegularViewModal(service) {
    const modalHtml = `
        <div class="modal-overlay" id="viewRegularModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Regular Service</h3>
                    <button class="modal-close" onclick="closeViewRegularModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Service Name:</label>
                            <span>${service.name || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Date:</label>
                            <span>${formatDate(service.date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Time:</label>
                            <span>${formatTime(service.time)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Location:</label>
                            <span>${service.location || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge ${getStatusClass(service.status)}">${service.status}</span>
                        </div>
                        <div class="detail-row">
                            <label>Description:</label>
                            <span>${service.description || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(service.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewRegularModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editRegularService(${service.id})">Edit Service</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewRegularModal() {
    const modal = document.getElementById('viewRegularModal');
    if (modal) {
        modal.remove();
    }
}
async function editRegularService(serviceId) {
    try {
        const response = await fetch(`api/regular_services.php?id=${serviceId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const service = data.data[0];
            showRegularEditModal(service);
        } else {
            alert('Error loading regular service details');
        }
    } catch (error) {
        console.error('Error editing regular service:', error);
        alert('Error loading regular service details');
    }
}

async function showRegularEditModal(service) {
    const modalHtml = `
        <div class="modal-overlay" id="editRegularModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Regular Service</h3>
                    <button class="modal-close" onclick="closeEditRegularModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editRegularForm">
                        <input type="hidden" id="editRegularId" value="${service.id}">
                        <div class="form-group">
                            <label for="editRegularName">Service Name *</label>
                            <input type="text" id="editRegularName" name="name" value="${service.name || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editRegularDate">Date *</label>
                            <input type="date" id="editRegularDate" name="date" value="${service.date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editRegularTime">Time *</label>
                            <input type="time" id="editRegularTime" name="time" value="${service.time}" required>
                        </div>
                        <div class="form-group">
                            <label for="editRegularLocation">Location *</label>
                            <input type="text" id="editRegularLocation" name="location" value="${service.location || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editRegularStatus">Status *</label>
                            <select id="editRegularStatus" name="status" required>
                                <option value="">Select Status</option>
                                <option value="planned" ${service.status === 'planned' ? 'selected' : ''}>Planned</option>
                                <option value="confirmed" ${service.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                <option value="completed" ${service.status === 'completed' ? 'selected' : ''}>Completed</option>
                                <option value="cancelled" ${service.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editRegularDescription">Description</label>
                            <textarea id="editRegularDescription" name="description" rows="3" placeholder="Enter service description">${service.description || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditRegularModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateRegularService()">Update Service</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditRegularModal() {
    const modal = document.getElementById('editRegularModal');
    if (modal) {
        modal.remove();
    }
}

async function updateRegularService() {
    const form = document.getElementById('editRegularForm');
    const formData = new FormData(form);
    const serviceId = document.getElementById('editRegularId').value;

    const serviceData = {
        id: serviceId,
        name: formData.get('name'),
        date: formData.get('date'),
        time: formData.get('time'),
        location: formData.get('location'),
        status: formData.get('status'),
        description: formData.get('description').trim() || null
    };

    try {
        const response = await fetch('api/regular_services.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(serviceData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Regular service updated successfully!');
            closeEditRegularModal();
            loadRegularData();
        } else {
            alert('Error updating service: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating regular service:', error);
        alert('Error updating service. Please try again.');
    }
}

async function deleteRegularService(serviceId) {
    if (confirm('Are you sure you want to delete this regular service? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/regular_services.php?id=${serviceId}`, {
                method: 'DELETE'
            });
            const data = await response.json();

            if (data.success) {
                alert('Regular service deleted successfully');
                loadRegularData();
            } else {
                alert('Error deleting service: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting regular service:', error);
            alert('Error deleting service');
        }
    }
}

async function exportRegularData() {
    console.log('exportRegularData called');
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredRegularData.length > 0 ? filteredRegularData : allRegularData;
        console.log('Data to export:', dataToExport);

        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }

        const csv = convertRegularToCSV(dataToExport);
        console.log('CSV data:', csv);

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `regular_services_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('Regular services data exported successfully!');
    } catch (error) {
        console.error('Error exporting regular services data:', error);
        alert('Error exporting data. Please try again.');
    }
}

function convertRegularToCSV(data) {
    if (data.length === 0) return '';

    const headers = ['Service Name', 'Date', 'Time', 'Location', 'Status', 'Description'];
    const csvRows = [headers.join(',')];

    data.forEach(service => {
        const row = [
            `"${service.name || ''}"`,
            `"${service.date || ''}"`,
            `"${service.time || ''}"`,
            `"${service.location || ''}"`,
            `"${service.status || ''}"`,
            `"${service.description || ''}"`
        ];
        csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
}

// Status Workflow Functions
let selectedServices = [];

function toggleAllRegularSelection() {
    const selectAllCheckbox = document.getElementById('selectAllRegular');
    const checkboxes = document.querySelectorAll('.regular-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox.checked;
    });
    
    updateSelectedServices();
}

function updateSelectedServices() {
    const checkboxes = document.querySelectorAll('.regular-checkbox:checked');
    selectedServices = Array.from(checkboxes).map(cb => parseInt(cb.value));
    
    // Update action buttons visibility
    const confirmBtn = document.getElementById('confirmSelectedBtn');
    const completeBtn = document.getElementById('completeSelectedBtn');
    
    if (selectedServices.length > 0) {
        confirmBtn.style.display = 'inline-block';
        completeBtn.style.display = 'inline-block';
        
        // Update button text with count
        confirmBtn.innerHTML = `<i class="fas fa-check"></i> Confirm Selected (${selectedServices.length})`;
        completeBtn.innerHTML = `<i class="fas fa-check-circle"></i> Mark Complete (${selectedServices.length})`;
    } else {
        confirmBtn.style.display = 'none';
        completeBtn.style.display = 'none';
    }
}

async function quickUpdateStatus(serviceId, newStatus) {
    try {
        // Get the service data first
        const response = await fetch(`api/regular_services.php?id=${serviceId}`);
        const data = await response.json();

        if (!data.success || !data.data) {
            alert('Error loading service data');
            return;
        }

        const service = data.data[0];
        
        // Update the status
        const updateData = {
            id: serviceId,
            name: service.name,
            date: service.date,
            time: service.time,
            location: service.location,
            status: newStatus,
            description: service.description
        };

        const updateResponse = await fetch('api/regular_services.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData)
        });

        const updateResult = await updateResponse.json();

        if (updateResult.success) {
            // Show success message
            const statusMessages = {
                'confirmed': 'Service confirmed successfully!',
                'completed': 'Service marked as completed!',
                'cancelled': 'Service cancelled successfully!'
            };
            
            alert(statusMessages[newStatus] || 'Status updated successfully!');
            
            // Reload data to show updated status
            loadRegularData();
        } else {
            alert('Error updating status: ' + (updateResult.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating service status:', error);
        alert('Error updating status. Please try again.');
    }
}

async function confirmSelectedServices() {
    if (selectedServices.length === 0) {
        alert('Please select services to confirm.');
        return;
    }

    if (confirm(`Are you sure you want to confirm ${selectedServices.length} selected service(s)?`)) {
        await bulkUpdateStatus(selectedServices, 'confirmed');
    }
}

async function completeSelectedServices() {
    if (selectedServices.length === 0) {
        alert('Please select services to mark as complete.');
        return;
    }

    if (confirm(`Are you sure you want to mark ${selectedServices.length} selected service(s) as complete?`)) {
        await bulkUpdateStatus(selectedServices, 'completed');
    }
}

async function bulkUpdateStatus(serviceIds, newStatus) {
    let successCount = 0;
    let errorCount = 0;

    for (const serviceId of serviceIds) {
        try {
            // Get the service data first
            const response = await fetch(`api/regular_services.php?id=${serviceId}`);
            const data = await response.json();

            if (!data.success || !data.data) {
                errorCount++;
                continue;
            }

            const service = data.data[0];
            
            // Update the status
            const updateData = {
                id: serviceId,
                name: service.name,
                date: service.date,
                time: service.time,
                location: service.location,
                status: newStatus,
                description: service.description
            };

            const updateResponse = await fetch('api/regular_services.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            const updateResult = await updateResponse.json();

            if (updateResult.success) {
                successCount++;
            } else {
                errorCount++;
            }
        } catch (error) {
            console.error(`Error updating service ${serviceId}:`, error);
            errorCount++;
        }
    }

    // Show results
    if (successCount > 0 && errorCount === 0) {
        const statusMessages = {
            'confirmed': 'confirmed',
            'completed': 'marked as completed',
            'cancelled': 'cancelled'
        };
        
        alert(`Successfully ${statusMessages[newStatus]} ${successCount} service(s)!`);
    } else if (successCount > 0 && errorCount > 0) {
        alert(`Successfully updated ${successCount} service(s), but ${errorCount} failed.`);
    } else {
        alert(`Failed to update ${errorCount} service(s).`);
    }

    // Clear selection and reload data
    selectedServices = [];
    document.getElementById('selectAllRegular').checked = false;
    loadRegularData();
}

// Global variables for special events filtering
let allSpecialEventsData = [];
let filteredSpecialEventsData = [];

// Special Events Functions
function showSpecialEvents() {
    console.log('showSpecialEvents called');
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show special events section
    const specialSection = document.getElementById('special-events');
    console.log('Special events section found:', specialSection);
    if (specialSection) {
        specialSection.classList.add('active');
    }

    // Update page title
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
        pageTitle.textContent = 'Special Events';
    }

    // Clear any existing table content first
    const tableBody = document.getElementById('specialEventsTableBody');
    if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="8" class="no-data">Loading special events...</td></tr>';
    }

    // Load special events data
    loadSpecialEventsData();
}

async function loadSpecialEventsData() {
    try {
        const response = await fetch('api/special_events.php?t=' + Date.now());

        // Check if response is ok
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Get response text first to debug
        const responseText = await response.text();
        console.log('Raw special events response:', responseText);

        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response was not valid JSON:', responseText);
            displaySpecialEventsError('Server returned invalid data. Please check the console for details.');
            return;
        }

        if (data.success) {
            // Store all data globally for filtering
            allSpecialEventsData = data.data;
            filteredSpecialEventsData = [...allSpecialEventsData];

            console.log('Loading special events data:', allSpecialEventsData);
            displaySpecialEvents(filteredSpecialEventsData);
            updateSpecialEventsCounts(data.planned_count, data.confirmed_count, data.total_count);
            
            // Clear any existing selections
            selectedSpecialEvents = [];
            const selectAllCheckbox = document.getElementById('selectAllSpecial');
            if (selectAllCheckbox) {
                selectAllCheckbox.checked = false;
            }
            updateSelectedSpecialEvents();
        } else {
            console.error('API returned error:', data.error);
            displaySpecialEventsError('Failed to load special events: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error loading special events data:', error);
        displaySpecialEventsError('Error loading special events: ' + error.message);
    }
}

function displaySpecialEvents(events) {
    console.log('displaySpecialEvents called with:', events);
    
    const tableBody = document.getElementById('specialEventsTableBody');
    if (!tableBody) {
        console.error('specialEventsTableBody element not found');
        // Try to find the table body element
        const table = document.querySelector('#specialEventsTable tbody');
        if (table) {
            console.log('Found table body via querySelector');
            tableBody = table;
        } else {
            console.error('Could not find special events table body');
            return;
        }
    }

    console.log('Table body found:', tableBody);
    console.log('Displaying special events:', events);

    // Clear the table body completely
    while (tableBody.firstChild) {
        tableBody.removeChild(tableBody.firstChild);
    }

    if (events.length === 0) {
        const noDataRow = document.createElement('tr');
        noDataRow.innerHTML = '<td colspan="8" class="no-data">No special events found</td>';
        tableBody.appendChild(noDataRow);
        return;
    }

    // Create table rows one by one
    events.forEach((event, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" class="table-checkbox special-checkbox" value="${event.id}" onchange="updateSelectedSpecialEvents()"></td>
            <td>${event.name || '-'}</td>
            <td>${formatDate(event.date)}</td>
            <td>${formatTime(event.time)}</td>
            <td>${event.location || '-'}</td>
            <td><span class="status-badge ${getStatusClass(event.status)}">${event.status}</span></td>
            <td>
                <div class="quick-actions">
                    ${event.status === 'planned' ? `<button class="quick-action-btn confirm" onclick="quickUpdateSpecialEventStatus(${event.id}, 'confirmed')" title="Confirm Event">✓</button>` : ''}
                    ${event.status === 'confirmed' ? `<button class="quick-action-btn complete" onclick="quickUpdateSpecialEventStatus(${event.id}, 'completed')" title="Mark Complete">✓</button>` : ''}
                    ${event.status !== 'cancelled' ? `<button class="quick-action-btn cancel" onclick="quickUpdateSpecialEventStatus(${event.id}, 'cancelled')" title="Cancel Event">✗</button>` : ''}
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewSpecialEvent(${event.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editSpecialEvent(${event.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteSpecialEvent(${event.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
    
    console.log('Special events table updated with', events.length, 'events');
    console.log('Table body now has', tableBody.children.length, 'rows');
}

function displaySpecialEventsError(message) {
    const tableBody = document.getElementById('specialEventsTableBody');
    if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="8" class="no-data">${message}</td></tr>`;
    }
}

function updateSpecialEventsCounts(plannedCount, confirmedCount, totalCount) {
    const plannedElement = document.getElementById('specialPlannedCount');
    const confirmedElement = document.getElementById('specialConfirmedCount');
    const totalElement = document.getElementById('specialTotalCount');
    
    if (plannedElement) {
        plannedElement.textContent = plannedCount;
    }
    if (confirmedElement) {
        confirmedElement.textContent = confirmedCount;
    }
    if (totalElement) {
        totalElement.textContent = `(${totalCount} total events)`;
    }
}

// Special events filtering functions
function filterSpecialEventsData() {
    const searchTerm = document.getElementById('specialSearchInput').value.toLowerCase();
    const dateFrom = document.getElementById('specialDateFrom').value;
    const dateTo = document.getElementById('specialDateTo').value;
    const statusFilter = document.getElementById('specialStatusFilter').value;

    filteredSpecialEventsData = allSpecialEventsData.filter(event => {
        // Search filter
        const matchesSearch = !searchTerm ||
            (event.name && event.name.toLowerCase().includes(searchTerm)) ||
            (event.location && event.location.toLowerCase().includes(searchTerm));

        // Date filter
        let matchesDate = true;
        if (dateFrom || dateTo) {
            const eventDate = new Date(event.date);
            if (dateFrom) {
                const fromDate = new Date(dateFrom);
                matchesDate = matchesDate && eventDate >= fromDate;
            }
            if (dateTo) {
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999); // Include the entire day
                matchesDate = matchesDate && eventDate <= toDate;
            }
        }

        // Status filter
        const matchesStatus = !statusFilter || event.status === statusFilter;

        return matchesSearch && matchesDate && matchesStatus;
    });

    displaySpecialEvents(filteredSpecialEventsData);
    updateSpecialEventsCounts(
        filteredSpecialEventsData.filter(e => e.status === 'planned').length,
        filteredSpecialEventsData.filter(e => e.status === 'confirmed').length,
        filteredSpecialEventsData.length
    );
}

function clearSpecialEventsFilters() {
    document.getElementById('specialSearchInput').value = '';
    document.getElementById('specialDateFrom').value = '';
    document.getElementById('specialDateTo').value = '';
    document.getElementById('specialStatusFilter').value = '';

    // Show all data
    filteredSpecialEventsData = [...allSpecialEventsData];
    displaySpecialEvents(filteredSpecialEventsData);
    updateSpecialEventsCounts(
        filteredSpecialEventsData.filter(e => e.status === 'planned').length,
        filteredSpecialEventsData.filter(e => e.status === 'confirmed').length,
        filteredSpecialEventsData.length
    );
}

// Special Events Status Workflow Functions
let selectedSpecialEvents = [];

function toggleAllSpecialSelection() {
    const selectAllCheckbox = document.getElementById('selectAllSpecial');
    const checkboxes = document.querySelectorAll('.special-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox.checked;
    });
    
    updateSelectedSpecialEvents();
}

function updateSelectedSpecialEvents() {
    const checkboxes = document.querySelectorAll('.special-checkbox:checked');
    selectedSpecialEvents = Array.from(checkboxes).map(cb => parseInt(cb.value));
    
    // Update action buttons visibility
    const confirmBtn = document.getElementById('confirmSelectedSpecialBtn');
    const completeBtn = document.getElementById('completeSelectedSpecialBtn');
    
    if (selectedSpecialEvents.length > 0) {
        confirmBtn.style.display = 'inline-block';
        completeBtn.style.display = 'inline-block';
        
        // Update button text with count
        confirmBtn.innerHTML = `<i class="fas fa-check"></i> Confirm Selected (${selectedSpecialEvents.length})`;
        completeBtn.innerHTML = `<i class="fas fa-check-circle"></i> Mark Complete (${selectedSpecialEvents.length})`;
    } else {
        confirmBtn.style.display = 'none';
        completeBtn.style.display = 'none';
    }
}

async function quickUpdateSpecialEventStatus(eventId, newStatus) {
    try {
        // Get the event data first
        const response = await fetch(`api/special_events.php?id=${eventId}`);
        const data = await response.json();

        if (!data.success || !data.data) {
            alert('Error loading event data');
            return;
        }

        const event = data.data[0];
        
        // Update the status
        const updateData = {
            id: eventId,
            name: event.name,
            date: event.date,
            time: event.time,
            location: event.location,
            status: newStatus,
            description: event.description
        };

        const updateResponse = await fetch('api/special_events.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData)
        });

        const updateResult = await updateResponse.json();

        if (updateResult.success) {
            // Show success message
            const statusMessages = {
                'confirmed': 'Event confirmed successfully!',
                'completed': 'Event marked as completed!',
                'cancelled': 'Event cancelled successfully!'
            };
            
            alert(statusMessages[newStatus] || 'Status updated successfully!');
            
            // Reload data to show updated status
            loadSpecialEventsData();
        } else {
            alert('Error updating status: ' + (updateResult.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating special event status:', error);
        alert('Error updating status. Please try again.');
    }
}

async function confirmSelectedSpecialEvents() {
    if (selectedSpecialEvents.length === 0) {
        alert('Please select events to confirm.');
        return;
    }

    if (confirm(`Are you sure you want to confirm ${selectedSpecialEvents.length} selected event(s)?`)) {
        await bulkUpdateSpecialEventStatus(selectedSpecialEvents, 'confirmed');
    }
}

async function completeSelectedSpecialEvents() {
    if (selectedSpecialEvents.length === 0) {
        alert('Please select events to mark as complete.');
        return;
    }

    if (confirm(`Are you sure you want to mark ${selectedSpecialEvents.length} selected event(s) as complete?`)) {
        await bulkUpdateSpecialEventStatus(selectedSpecialEvents, 'completed');
    }
}

async function bulkUpdateSpecialEventStatus(eventIds, newStatus) {
    let successCount = 0;
    let errorCount = 0;

    for (const eventId of eventIds) {
        try {
            // Get the event data first
            const response = await fetch(`api/special_events.php?id=${eventId}`);
            const data = await response.json();

            if (!data.success || !data.data) {
                errorCount++;
                continue;
            }

            const event = data.data[0];
            
            // Update the status
            const updateData = {
                id: eventId,
                name: event.name,
                date: event.date,
                time: event.time,
                location: event.location,
                status: newStatus,
                description: event.description
            };

            const updateResponse = await fetch('api/special_events.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            const updateResult = await updateResponse.json();

            if (updateResult.success) {
                successCount++;
            } else {
                errorCount++;
            }
        } catch (error) {
            console.error(`Error updating event ${eventId}:`, error);
            errorCount++;
        }
    }

    // Show results
    if (successCount > 0 && errorCount === 0) {
        const statusMessages = {
            'confirmed': 'confirmed',
            'completed': 'marked as completed',
            'cancelled': 'cancelled'
        };
        
        alert(`Successfully ${statusMessages[newStatus]} ${successCount} event(s)!`);
    } else if (successCount > 0 && errorCount > 0) {
        alert(`Successfully updated ${successCount} event(s), but ${errorCount} failed.`);
    } else {
        alert(`Failed to update ${errorCount} event(s).`);
    }

    // Clear selection and reload data
    selectedSpecialEvents = [];
    document.getElementById('selectAllSpecial').checked = false;
    loadSpecialEventsData();
}
// Special Events CRUD Functions
async function showAddSpecialEventModal() {
    console.log('showAddSpecialEventModal called');
    
    const modalHtml = `
        <div class="modal-overlay" id="addSpecialEventModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Add Special Event</h3>
                    <button class="modal-close" onclick="closeAddSpecialEventModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addSpecialEventForm">
                        <div class="form-group">
                            <label for="specialEventName">Event Name *</label>
                            <input type="text" id="specialEventName" name="name" required>
                        </div>
                        <div class="form-group">
                            <label for="specialEventDate">Date *</label>
                            <input type="date" id="specialEventDate" name="date" required>
                        </div>
                        <div class="form-group">
                            <label for="specialEventTime">Time *</label>
                            <input type="time" id="specialEventTime" name="time" required>
                        </div>
                        <div class="form-group">
                            <label for="specialEventLocation">Location *</label>
                            <input type="text" id="specialEventLocation" name="location" required>
                        </div>
                        <div class="form-group">
                            <label for="specialEventStatus">Status *</label>
                            <select id="specialEventStatus" name="status" required>
                                <option value="">Select Status</option>
                                <option value="planned">Planned</option>
                                <option value="confirmed">Confirmed</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="specialEventDescription">Description</label>
                            <textarea id="specialEventDescription" name="description" rows="3" placeholder="Enter event description"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeAddSpecialEventModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="saveSpecialEvent()">Add Event</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Set tomorrow's date as default
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('specialEventDate').value = tomorrow.toISOString().split('T')[0];
    
    // Set default time to 10:00 AM
    document.getElementById('specialEventTime').value = '10:00';
}

function closeAddSpecialEventModal() {
    const modal = document.getElementById('addSpecialEventModal');
    if (modal) {
        modal.remove();
    }
}

async function saveSpecialEvent() {
    console.log('saveSpecialEvent called');
    
    const form = document.getElementById('addSpecialEventForm');
    if (!form) {
        alert('Form not found');
        return;
    }
    
    const formData = new FormData(form);

    const eventData = {
        name: formData.get('name'),
        date: formData.get('date'),
        time: formData.get('time'),
        location: formData.get('location'),
        status: formData.get('status'),
        description: formData.get('description').trim() || null
    };

    console.log('Saving event data:', eventData);

    try {
        const response = await fetch('api/special_events.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(eventData)
        });

        const data = await response.json();
        console.log('Save response:', data);

        if (data.success) {
            alert('Special event added successfully!');
            closeAddSpecialEventModal();
            
            // Clear any filters to show the new event
            const searchInput = document.getElementById('specialSearchInput');
            const dateFrom = document.getElementById('specialDateFrom');
            const dateTo = document.getElementById('specialDateTo');
            const statusFilter = document.getElementById('specialStatusFilter');
            
            if (searchInput) searchInput.value = '';
            if (dateFrom) dateFrom.value = '';
            if (dateTo) dateTo.value = '';
            if (statusFilter) statusFilter.value = '';
            
            // Force refresh the data
            console.log('Refreshing special events data after adding new event...');
            await loadSpecialEventsData();
            
            console.log('Special event saved and table refreshed');
        } else {
            alert('Error adding event: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding special event:', error);
        alert('Error adding event. Please try again.');
    }
}

async function viewSpecialEvent(eventId) {
    try {
        const response = await fetch(`api/special_events.php?id=${eventId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const event = data.data[0];
            showSpecialEventViewModal(event);
        } else {
            alert('Error loading special event details');
        }
    } catch (error) {
        console.error('Error viewing special event:', error);
        alert('Error loading special event details');
    }
}

function showSpecialEventViewModal(event) {
    const modalHtml = `
        <div class="modal-overlay" id="viewSpecialEventModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>View Special Event</h3>
                    <button class="modal-close" onclick="closeViewSpecialEventModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="view-details">
                        <div class="detail-row">
                            <label>Event Name:</label>
                            <span>${event.name || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Date:</label>
                            <span>${formatDate(event.date)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Time:</label>
                            <span>${formatTime(event.time)}</span>
                        </div>
                        <div class="detail-row">
                            <label>Location:</label>
                            <span>${event.location || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Status:</label>
                            <span class="status-badge ${getStatusClass(event.status)}">${event.status}</span>
                        </div>
                        <div class="detail-row">
                            <label>Description:</label>
                            <span>${event.description || '-'}</span>
                        </div>
                        <div class="detail-row">
                            <label>Created:</label>
                            <span>${formatDate(event.created_at)}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeViewSpecialEventModal()">Close</button>
                    <button type="button" class="btn btn-orange" onclick="editSpecialEvent(${event.id})">Edit Event</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeViewSpecialEventModal() {
    const modal = document.getElementById('viewSpecialEventModal');
    if (modal) {
        modal.remove();
    }
}

async function editSpecialEvent(eventId) {
    try {
        const response = await fetch(`api/special_events.php?id=${eventId}`);
        const data = await response.json();

        if (data.success && data.data) {
            const event = data.data[0];
            showSpecialEventEditModal(event);
        } else {
            alert('Error loading special event details');
        }
    } catch (error) {
        console.error('Error editing special event:', error);
        alert('Error loading special event details');
    }
}

async function showSpecialEventEditModal(event) {
    const modalHtml = `
        <div class="modal-overlay" id="editSpecialEventModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Edit Special Event</h3>
                    <button class="modal-close" onclick="closeEditSpecialEventModal()">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editSpecialEventForm">
                        <input type="hidden" id="editSpecialEventId" value="${event.id}">
                        <div class="form-group">
                            <label for="editSpecialEventName">Event Name *</label>
                            <input type="text" id="editSpecialEventName" name="name" value="${event.name || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialEventDate">Date *</label>
                            <input type="date" id="editSpecialEventDate" name="date" value="${event.date}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialEventTime">Time *</label>
                            <input type="time" id="editSpecialEventTime" name="time" value="${event.time}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialEventLocation">Location *</label>
                            <input type="text" id="editSpecialEventLocation" name="location" value="${event.location || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialEventStatus">Status *</label>
                            <select id="editSpecialEventStatus" name="status" required>
                                <option value="">Select Status</option>
                                <option value="planned" ${event.status === 'planned' ? 'selected' : ''}>Planned</option>
                                <option value="confirmed" ${event.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                <option value="completed" ${event.status === 'completed' ? 'selected' : ''}>Completed</option>
                                <option value="cancelled" ${event.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editSpecialEventDescription">Description</label>
                            <textarea id="editSpecialEventDescription" name="description" rows="3" placeholder="Enter event description">${event.description || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-gray" onclick="closeEditSpecialEventModal()">Cancel</button>
                    <button type="button" class="btn btn-orange" onclick="updateSpecialEvent()">Update Event</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeEditSpecialEventModal() {
    const modal = document.getElementById('editSpecialEventModal');
    if (modal) {
        modal.remove();
    }
}

async function updateSpecialEvent() {
    const form = document.getElementById('editSpecialEventForm');
    const formData = new FormData(form);
    const eventId = document.getElementById('editSpecialEventId').value;

    const eventData = {
        id: eventId,
        name: formData.get('name'),
        date: formData.get('date'),
        time: formData.get('time'),
        location: formData.get('location'),
        status: formData.get('status'),
        description: formData.get('description').trim() || null
    };

    try {
        const response = await fetch('api/special_events.php', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(eventData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Special event updated successfully!');
            closeEditSpecialEventModal();
            loadSpecialEventsData();
        } else {
            alert('Error updating event: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error updating special event:', error);
        alert('Error updating event. Please try again.');
    }
}

async function deleteSpecialEvent(eventId) {
    if (confirm('Are you sure you want to delete this special event? This action cannot be undone.')) {
        try {
            const response = await fetch(`api/special_events.php?id=${eventId}`, {
                method: 'DELETE'
            });
            const data = await response.json();

            if (data.success) {
                alert('Special event deleted successfully');
                loadSpecialEventsData();
            } else {
                alert('Error deleting event: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error deleting special event:', error);
            alert('Error deleting event');
        }
    }
}

async function exportSpecialEventsData() {
    console.log('exportSpecialEventsData called');
    try {
        // Export filtered data if filters are applied, otherwise export all data
        const dataToExport = filteredSpecialEventsData.length > 0 ? filteredSpecialEventsData : allSpecialEventsData;
        console.log('Data to export:', dataToExport);

        if (dataToExport.length === 0) {
            alert('No data to export');
            return;
        }

        const csv = convertSpecialEventsToCSV(dataToExport);
        console.log('CSV data:', csv);

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `special_events_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('Special events data exported successfully!');
    } catch (error) {
        console.error('Error exporting special events data:', error);
        alert('Error exporting data. Please try again.');
    }
}
    function convertSpecialEventsToCSV(data) {
        if (data.length === 0) return '';

        const headers = ['Event Name', 'Date', 'Time', 'Location', 'Status', 'Description'];
        const csvRows = [headers.join(',')];

        data.forEach(event => {
            const row = [
                `"${event.name || ''}"`,
                `"${event.date || ''}"`,
                `"${event.time || ''}"`,
                `"${event.location || ''}"`,
                `"${event.status || ''}"`,
                `"${event.description || ''}"`
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }

    // Global variables for ministry events filtering
    let allMinistryEventsData = [];
    let filteredMinistryEventsData = [];

    // Ministry Events Functions
    function showMinistryEvents() {
        console.log('showMinistryEvents called');
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show ministry events section
        const ministrySection = document.getElementById('ministry-events');
        console.log('Ministry events section found:', ministrySection);
        if (ministrySection) {
            ministrySection.classList.add('active');
        }

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = 'Ministry Events';
        }

        // Clear any existing table content first
        const tableBody = document.getElementById('ministryEventsTableBody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" class="no-data">Loading ministry events...</td></tr>';
        }

        // Load ministry events data
        loadMinistryEventsData();
    }

    async function loadMinistryEventsData() {
        try {
            const response = await fetch('api/ministry_events.php?t=' + Date.now());

            // Check if response is ok
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Get response text first to debug
            const responseText = await response.text();
            console.log('Raw ministry events response:', responseText);

            // Try to parse as JSON
            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                console.error('JSON parse error:', parseError);
                console.error('Response was not valid JSON:', responseText);
                displayMinistryEventsError('Server returned invalid data. Please check the console for details.');
                return;
            }

            if (data.success) {
                // Store all data globally for filtering
                allMinistryEventsData = data.data;
                filteredMinistryEventsData = [...allMinistryEventsData];

                console.log('Loading ministry events data:', allMinistryEventsData);
                displayMinistryEvents(filteredMinistryEventsData);
                updateMinistryEventsCounts(data.planned_count, data.confirmed_count, data.total_count);
                
                // Clear any existing selections
                selectedMinistryEvents = [];
                const selectAllCheckbox = document.getElementById('selectAllMinistry');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                }
                updateSelectedMinistryEvents();
            } else {
                console.error('API returned error:', data.error);
                displayMinistryEventsError('Failed to load ministry events: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error loading ministry events data:', error);
            displayMinistryEventsError('Error loading ministry events: ' + error.message);
        }
    }

    function displayMinistryEvents(events) {
        console.log('displayMinistryEvents called with:', events);
        
        const tableBody = document.getElementById('ministryEventsTableBody');
        if (!tableBody) {
            console.error('ministryEventsTableBody element not found');
            // Try to find the table body element
            const table = document.querySelector('#ministryEventsTable tbody');
            if (table) {
                console.log('Found table body via querySelector');
                tableBody = table;
            } else {
                console.error('Could not find ministry events table body');
                return;
            }
        }

        console.log('Table body found:', tableBody);
        console.log('Displaying ministry events:', events);

        // Clear the table body completely
        while (tableBody.firstChild) {
            tableBody.removeChild(tableBody.firstChild);
        }

        if (events.length === 0) {
            const noDataRow = document.createElement('tr');
            noDataRow.innerHTML = '<td colspan="8" class="no-data">No ministry events found</td>';
            tableBody.appendChild(noDataRow);
            return;
        }

        // Create table rows one by one
        events.forEach((event, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="table-checkbox ministry-checkbox" value="${event.id}" onchange="updateSelectedMinistryEvents()"></td>
                <td>${event.name || '-'}</td>
                <td>${formatDate(event.date)}</td>
                <td>${formatTime(event.time)}</td>
                <td>${event.location || '-'}</td>
                <td><span class="status-badge ${getStatusClass(event.status)}">${event.status}</span></td>
                <td>
                    <div class="quick-actions">
                        ${event.status === 'planned' ? `<button class="quick-action-btn confirm" onclick="quickUpdateMinistryEventStatus(${event.id}, 'confirmed')" title="Confirm Event">✓</button>` : ''}
                        ${event.status === 'confirmed' ? `<button class="quick-action-btn complete" onclick="quickUpdateMinistryEventStatus(${event.id}, 'completed')" title="Mark Complete">✓</button>` : ''}
                        ${event.status !== 'cancelled' ? `<button class="quick-action-btn cancel" onclick="quickUpdateMinistryEventStatus(${event.id}, 'cancelled')" title="Cancel Event">✗</button>` : ''}
                    </div>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="viewMinistryEvent(${event.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" onclick="editMinistryEvent(${event.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteMinistryEvent(${event.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
        
        console.log('Ministry events table updated with', events.length, 'events');
        console.log('Table body now has', tableBody.children.length, 'rows');
    }

    function displayMinistryEventsError(message) {
        const tableBody = document.getElementById('ministryEventsTableBody');
        if (tableBody) {
            tableBody.innerHTML = `<tr><td colspan="8" class="no-data">${message}</td></tr>`;
        }
    }

    function updateMinistryEventsCounts(plannedCount, confirmedCount, totalCount) {
        const plannedElement = document.getElementById('ministryPlannedCount');
        const confirmedElement = document.getElementById('ministryConfirmedCount');
        const totalElement = document.getElementById('ministryTotalCount');
        
        if (plannedElement) {
            plannedElement.textContent = plannedCount;
        }
        if (confirmedElement) {
            confirmedElement.textContent = confirmedCount;
        }
        if (totalElement) {
            totalElement.textContent = `(${totalCount} total events)`;
        }
    }

    // Ministry events filtering functions
    function filterMinistryEventsData() {
        const searchTerm = document.getElementById('ministrySearchInput').value.toLowerCase();
        const dateFrom = document.getElementById('ministryDateFrom').value;
        const dateTo = document.getElementById('ministryDateTo').value;
        const statusFilter = document.getElementById('ministryStatusFilter').value;

        filteredMinistryEventsData = allMinistryEventsData.filter(event => {
            // Search filter
            const matchesSearch = !searchTerm ||
                (event.name && event.name.toLowerCase().includes(searchTerm)) ||
                (event.location && event.location.toLowerCase().includes(searchTerm));

            // Date filter
            let matchesDate = true;
            if (dateFrom || dateTo) {
                const eventDate = new Date(event.date);
                if (dateFrom) {
                    const fromDate = new Date(dateFrom);
                    matchesDate = matchesDate && eventDate >= fromDate;
                }
                if (dateTo) {
                    const toDate = new Date(dateTo);
                    toDate.setHours(23, 59, 59, 999); // Include the entire day
                    matchesDate = matchesDate && eventDate <= toDate;
                }
            }

            // Status filter
            const matchesStatus = !statusFilter || event.status === statusFilter;

            return matchesSearch && matchesDate && matchesStatus;
        });

        displayMinistryEvents(filteredMinistryEventsData);
        updateMinistryEventsCounts(
            filteredMinistryEventsData.filter(e => e.status === 'planned').length,
            filteredMinistryEventsData.filter(e => e.status === 'confirmed').length,
            filteredMinistryEventsData.length
        );
    }

    function clearMinistryEventsFilters() {
        document.getElementById('ministrySearchInput').value = '';
        document.getElementById('ministryDateFrom').value = '';
        document.getElementById('ministryDateTo').value = '';
        document.getElementById('ministryStatusFilter').value = '';

        // Show all data
        filteredMinistryEventsData = [...allMinistryEventsData];
        displayMinistryEvents(filteredMinistryEventsData);
        updateMinistryEventsCounts(
            filteredMinistryEventsData.filter(e => e.status === 'planned').length,
            filteredMinistryEventsData.filter(e => e.status === 'confirmed').length,
            filteredMinistryEventsData.length
        );
    }

    // Ministry Events Status Workflow Functions
    let selectedMinistryEvents = [];

    function toggleAllMinistrySelection() {
        const selectAllCheckbox = document.getElementById('selectAllMinistry');
        const checkboxes = document.querySelectorAll('.ministry-checkbox');
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = selectAllCheckbox.checked;
        });
        
        updateSelectedMinistryEvents();
    }

    function updateSelectedMinistryEvents() {
        const checkboxes = document.querySelectorAll('.ministry-checkbox:checked');
        selectedMinistryEvents = Array.from(checkboxes).map(cb => parseInt(cb.value));
        
        // Update action buttons visibility
        const confirmBtn = document.getElementById('confirmSelectedMinistryBtn');
        const completeBtn = document.getElementById('completeSelectedMinistryBtn');
        
        if (selectedMinistryEvents.length > 0) {
            confirmBtn.style.display = 'inline-block';
            completeBtn.style.display = 'inline-block';
            
            // Update button text with count
            confirmBtn.innerHTML = `<i class="fas fa-check"></i> Confirm Selected (${selectedMinistryEvents.length})`;
            completeBtn.innerHTML = `<i class="fas fa-check-circle"></i> Mark Complete (${selectedMinistryEvents.length})`;
        } else {
            confirmBtn.style.display = 'none';
            completeBtn.style.display = 'none';
        }
    }

    async function quickUpdateMinistryEventStatus(eventId, newStatus) {
        try {
            // Get the event data first
            const response = await fetch(`api/ministry_events.php?id=${eventId}`);
            const data = await response.json();

            if (!data.success || !data.data) {
                alert('Error loading event data');
                return;
            }

            const event = data.data[0];
            
            // Update the status
            const updateData = {
                id: eventId,
                name: event.name,
                date: event.date,
                time: event.time,
                location: event.location,
                status: newStatus,
                description: event.description
            };

            const updateResponse = await fetch('api/ministry_events.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            const updateResult = await updateResponse.json();

            if (updateResult.success) {
                // Show success message
                const statusMessages = {
                    'confirmed': 'Event confirmed successfully!',
                    'completed': 'Event marked as completed!',
                    'cancelled': 'Event cancelled successfully!'
                };
                
                alert(statusMessages[newStatus] || 'Status updated successfully!');
                
                // Reload data to show updated status
                loadMinistryEventsData();
            } else {
                alert('Error updating status: ' + (updateResult.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error updating ministry event status:', error);
            alert('Error updating status. Please try again.');
        }
    }

    async function confirmSelectedMinistryEvents() {
        if (selectedMinistryEvents.length === 0) {
            alert('Please select events to confirm.');
            return;
        }

        if (confirm(`Are you sure you want to confirm ${selectedMinistryEvents.length} selected event(s)?`)) {
            await bulkUpdateMinistryEventStatus(selectedMinistryEvents, 'confirmed');
        }
    }

    async function completeSelectedMinistryEvents() {
        if (selectedMinistryEvents.length === 0) {
            alert('Please select events to mark as complete.');
            return;
        }

        if (confirm(`Are you sure you want to mark ${selectedMinistryEvents.length} selected event(s) as complete?`)) {
            await bulkUpdateMinistryEventStatus(selectedMinistryEvents, 'completed');
        }
    }

    async function bulkUpdateMinistryEventStatus(eventIds, newStatus) {
        let successCount = 0;
        let errorCount = 0;

        for (const eventId of eventIds) {
            try {
                // Get the event data first
                const response = await fetch(`api/ministry_events.php?id=${eventId}`);
                const data = await response.json();

                if (!data.success || !data.data) {
                    errorCount++;
                    continue;
                }

                const event = data.data[0];
                
                // Update the status
                const updateData = {
                    id: eventId,
                    name: event.name,
                    date: event.date,
                    time: event.time,
                    location: event.location,
                    status: newStatus,
                    description: event.description
                };

                const updateResponse = await fetch('api/ministry_events.php', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(updateData)
                });

                const updateResult = await updateResponse.json();

                if (updateResult.success) {
                    successCount++;
                } else {
                    errorCount++;
                }
            } catch (error) {
                console.error(`Error updating event ${eventId}:`, error);
                errorCount++;
            }
        }

        // Show results
        if (successCount > 0 && errorCount === 0) {
            const statusMessages = {
                'confirmed': 'confirmed',
                'completed': 'marked as completed',
                'cancelled': 'cancelled'
            };
            
            alert(`Successfully ${statusMessages[newStatus]} ${successCount} event(s)!`);
        } else if (successCount > 0 && errorCount > 0) {
            alert(`Successfully updated ${successCount} event(s), but ${errorCount} failed.`);
        } else {
            alert(`Failed to update ${errorCount} event(s).`);
        }

        // Clear selection and reload data
        selectedMinistryEvents = [];
        document.getElementById('selectAllMinistry').checked = false;
        loadMinistryEventsData();
    }

    // Ministry Events CRUD Functions
    async function showAddMinistryEventModal() {
        console.log('showAddMinistryEventModal called');
        
        const modalHtml = `
            <div class="modal-overlay" id="addMinistryEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Add Ministry Event</h3>
                        <button class="modal-close" onclick="closeAddMinistryEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="addMinistryEventForm">
                            <div class="form-group">
                                <label for="ministryEventName">Event Name *</label>
                                <input type="text" id="ministryEventName" name="name" required>
                            </div>
                            <div class="form-group">
                                <label for="ministryEventDate">Date *</label>
                                <input type="date" id="ministryEventDate" name="date" required>
                            </div>
                            <div class="form-group">
                                <label for="ministryEventTime">Time *</label>
                                <input type="time" id="ministryEventTime" name="time" required>
                            </div>
                            <div class="form-group">
                                <label for="ministryEventLocation">Location *</label>
                                <input type="text" id="ministryEventLocation" name="location" required>
                            </div>
                            <div class="form-group">
                                <label for="ministryEventStatus">Status *</label>
                                <select id="ministryEventStatus" name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="planned">Planned</option>
                                    <option value="confirmed">Confirmed</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="ministryEventDescription">Description</label>
                                <textarea id="ministryEventDescription" name="description" rows="3" placeholder="Enter event description"></textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeAddMinistryEventModal()">Cancel</button>
                        <button type="button" class="btn btn-orange" onclick="saveMinistryEvent()">Add Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Set tomorrow's date as default
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('ministryEventDate').value = tomorrow.toISOString().split('T')[0];
        
        // Set default time to 10:00 AM
        document.getElementById('ministryEventTime').value = '10:00';
    }

    function closeAddMinistryEventModal() {
        const modal = document.getElementById('addMinistryEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function saveMinistryEvent() {
        console.log('saveMinistryEvent called');
        
        const form = document.getElementById('addMinistryEventForm');
        if (!form) {
            alert('Form not found');
            return;
        }
        
        const formData = new FormData(form);

        const eventData = {
            name: formData.get('name'),
            date: formData.get('date'),
            time: formData.get('time'),
            location: formData.get('location'),
            status: formData.get('status'),
            description: formData.get('description').trim() || null
        };

        console.log('Saving event data:', eventData);

        try {
            const response = await fetch('api/ministry_events.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(eventData)
            });

            const data = await response.json();
            console.log('Save response:', data);

            if (data.success) {
                alert('Ministry event added successfully!');
                closeAddMinistryEventModal();
                
                // Clear any filters to show the new event
                const searchInput = document.getElementById('ministrySearchInput');
                const dateFrom = document.getElementById('ministryDateFrom');
                const dateTo = document.getElementById('ministryDateTo');
                const statusFilter = document.getElementById('ministryStatusFilter');
                
                if (searchInput) searchInput.value = '';
                if (dateFrom) dateFrom.value = '';
                if (dateTo) dateTo.value = '';
                if (statusFilter) statusFilter.value = '';
                
                // Force refresh the data
                console.log('Refreshing ministry events data after adding new event...');
                await loadMinistryEventsData();
                
                console.log('Ministry event saved and table refreshed');
            } else {
                alert('Error adding event: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error adding ministry event:', error);
            alert('Error adding event. Please try again.');
        }
    }

    async function viewMinistryEvent(eventId) {
        try {
            const response = await fetch(`api/ministry_events.php?id=${eventId}`);
            const data = await response.json();

            if (data.success && data.data) {
                const event = data.data[0];
                showMinistryEventViewModal(event);
            } else {
                alert('Error loading ministry event details');
            }
        } catch (error) {
            console.error('Error viewing ministry event:', error);
            alert('Error loading ministry event details');
        }
    }

    function showMinistryEventViewModal(event) {
        const modalHtml = `
            <div class="modal-overlay" id="viewMinistryEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>View Ministry Event</h3>
                        <button class="modal-close" onclick="closeViewMinistryEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="view-details">
                            <div class="detail-row">
                                <label>Event Name:</label>
                                <span>${event.name || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Date:</label>
                                <span>${formatDate(event.date)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Time:</label>
                                <span>${formatTime(event.time)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Location:</label>
                                <span>${event.location || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Status:</label>
                                <span class="status-badge ${getStatusClass(event.status)}">${event.status}</span>
                            </div>
                            <div class="detail-row">
                                <label>Description:</label>
                                <span>${event.description || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Created:</label>
                                <span>${formatDate(event.created_at)}</span>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeViewMinistryEventModal()">Close</button>
                        <button type="button" class="btn btn-orange" onclick="editMinistryEvent(${event.id})">Edit Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function closeViewMinistryEventModal() {
        const modal = document.getElementById('viewMinistryEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function editMinistryEvent(eventId) {
        try {
            const response = await fetch(`api/ministry_events.php?id=${eventId}`);
            const data = await response.json();

            if (data.success && data.data) {
                const event = data.data[0];
                showMinistryEventEditModal(event);
            } else {
                alert('Error loading ministry event details');
            }
        } catch (error) {
            console.error('Error editing ministry event:', error);
            alert('Error loading ministry event details');
        }
    }

    async function showMinistryEventEditModal(event) {
        const modalHtml = `
            <div class="modal-overlay" id="editMinistryEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Edit Ministry Event</h3>
                        <button class="modal-close" onclick="closeEditMinistryEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="editMinistryEventForm">
                            <input type="hidden" id="editMinistryEventId" value="${event.id}">
                            <div class="form-group">
                                <label for="editMinistryEventName">Event Name *</label>
                                <input type="text" id="editMinistryEventName" name="name" value="${event.name || ''}" required>
                            </div>
                            <div class="form-group">
                                <label for="editMinistryEventDate">Date *</label>
                                <input type="date" id="editMinistryEventDate" name="date" value="${event.date}" required>
                            </div>
                            <div class="form-group">
                                <label for="editMinistryEventTime">Time *</label>
                                <input type="time" id="editMinistryEventTime" name="time" value="${event.time}" required>
                            </div>
                            <div class="form-group">
                                <label for="editMinistryEventLocation">Location *</label>
                                <input type="text" id="editMinistryEventLocation" name="location" value="${event.location || ''}" required>
                            </div>
                            <div class="form-group">
                                <label for="editMinistryEventStatus">Status *</label>
                                <select id="editMinistryEventStatus" name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="planned" ${event.status === 'planned' ? 'selected' : ''}>Planned</option>
                                    <option value="confirmed" ${event.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="completed" ${event.status === 'completed' ? 'selected' : ''}>Completed</option>
                                    <option value="cancelled" ${event.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editMinistryEventDescription">Description</label>
                                <textarea id="editMinistryEventDescription" name="description" rows="3" placeholder="Enter event description">${event.description || ''}</textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeEditMinistryEventModal()">Cancel</button>
                        <button type="button" class="btn btn-orange" onclick="updateMinistryEvent()">Update Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function closeEditMinistryEventModal() {
        const modal = document.getElementById('editMinistryEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function updateMinistryEvent() {
        const form = document.getElementById('editMinistryEventForm');
        const formData = new FormData(form);
        const eventId = document.getElementById('editMinistryEventId').value;

        const eventData = {
            id: eventId,
            name: formData.get('name'),
            date: formData.get('date'),
            time: formData.get('time'),
            location: formData.get('location'),
            status: formData.get('status'),
            description: formData.get('description').trim() || null
        };

        try {
            const response = await fetch('api/ministry_events.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(eventData)
            });

            const data = await response.json();

            if (data.success) {
                alert('Ministry event updated successfully!');
                closeEditMinistryEventModal();
                loadMinistryEventsData();
            } else {
                alert('Error updating event: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error updating ministry event:', error);
            alert('Error updating event. Please try again.');
        }
    }

    async function deleteMinistryEvent(eventId) {
        if (confirm('Are you sure you want to delete this ministry event? This action cannot be undone.')) {
            try {
                const response = await fetch(`api/ministry_events.php?id=${eventId}`, {
                    method: 'DELETE'
                });
                const data = await response.json();

                if (data.success) {
                    alert('Ministry event deleted successfully');
                    loadMinistryEventsData();
                } else {
                    alert('Error deleting event: ' + (data.error || 'Unknown error'));
                }
            } catch (error) {
                console.error('Error deleting ministry event:', error);
                alert('Error deleting event');
            }
        }
    }
    async function exportMinistryEventsData() {
        console.log('exportMinistryEventsData called');
        try {
            // Export filtered data if filters are applied, otherwise export all data
            const dataToExport = filteredMinistryEventsData.length > 0 ? filteredMinistryEventsData : allMinistryEventsData;
            console.log('Data to export:', dataToExport);

            if (dataToExport.length === 0) {
                alert('No data to export');
                return;
            }

            const csv = convertMinistryEventsToCSV(dataToExport);
            console.log('CSV data:', csv);

            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ministry_events_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            alert('Ministry events data exported successfully!');
        } catch (error) {
            console.error('Error exporting ministry events data:', error);
            alert('Error exporting data. Please try again.');
        }
    }

    function convertMinistryEventsToCSV(data) {
        if (data.length === 0) return '';

        const headers = ['Event Name', 'Date', 'Time', 'Location', 'Status', 'Description'];
        const csvRows = [headers.join(',')];

        data.forEach(event => {
            const row = [
                `"${event.name || ''}"`,
                `"${event.date || ''}"`,
                `"${event.time || ''}"`,
                `"${event.location || ''}"`,
                `"${event.status || ''}"`,
                `"${event.description || ''}"`
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }

    // Global variables for community events filtering
    let allCommunityEventsData = [];
    let filteredCommunityEventsData = [];

    // Community Events Functions
    function showCommunityEvents() {
        console.log('showCommunityEvents called');
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show community events section
        const communitySection = document.getElementById('community-events');
        console.log('Community events section found:', communitySection);
        if (communitySection) {
            communitySection.classList.add('active');
        }

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = 'Community Events';
        }

        // Clear any existing table content first
        const tableBody = document.getElementById('communityEventsTableBody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" class="no-data">Loading community events...</td></tr>';
        }

        // Load community events data
        loadCommunityEventsData();
    }

    async function loadCommunityEventsData() {
        try {
            const response = await fetch('api/community_events.php?t=' + Date.now());

            // Check if response is ok
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Get response text first to debug
            const responseText = await response.text();
            console.log('Raw community events response:', responseText);

            // Try to parse as JSON
            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                console.error('JSON parse error:', parseError);
                console.error('Response was not valid JSON:', responseText);
                displayCommunityEventsError('Server returned invalid data. Please check the console for details.');
                return;
            }

            if (data.success) {
                // Store all data globally for filtering
                allCommunityEventsData = data.data;
                filteredCommunityEventsData = [...allCommunityEventsData];

                console.log('Loading community events data:', allCommunityEventsData);
                displayCommunityEvents(filteredCommunityEventsData);
                updateCommunityEventsCounts(data.planned_count, data.confirmed_count, data.total_count);
                
                // Clear any existing selections
                selectedCommunityEvents = [];
                const selectAllCheckbox = document.getElementById('selectAllCommunity');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                }
                updateSelectedCommunityEvents();
            } else {
                console.error('API returned error:', data.error);
                displayCommunityEventsError('Failed to load community events: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error loading community events data:', error);
            displayCommunityEventsError('Error loading community events: ' + error.message);
        }
    }

    function displayCommunityEvents(events) {
        console.log('displayCommunityEvents called with:', events);
        
        const tableBody = document.getElementById('communityEventsTableBody');
        if (!tableBody) {
            console.error('communityEventsTableBody element not found');
            // Try to find the table body element
            const table = document.querySelector('#communityEventsTable tbody');
            if (table) {
                console.log('Found table body via querySelector');
                tableBody = table;
            } else {
                console.error('Could not find community events table body');
                return;
            }
        }

        console.log('Table body found:', tableBody);
        console.log('Displaying community events:', events);

        // Clear the table body completely
        while (tableBody.firstChild) {
            tableBody.removeChild(tableBody.firstChild);
        }

        if (events.length === 0) {
            const noDataRow = document.createElement('tr');
            noDataRow.innerHTML = '<td colspan="8" class="no-data">No community events found</td>';
            tableBody.appendChild(noDataRow);
            return;
        }

        // Create table rows one by one
        events.forEach((event, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><input type="checkbox" class="table-checkbox community-checkbox" value="${event.id}" onchange="updateSelectedCommunityEvents()"></td>
                <td>${event.name || '-'}</td>
                <td>${formatDate(event.date)}</td>
                <td>${formatTime(event.time)}</td>
                <td>${event.location || '-'}</td>
                <td><span class="status-badge ${getStatusClass(event.status)}">${event.status}</span></td>
                <td>
                    <div class="quick-actions">
                        ${event.status === 'planned' ? `<button class="quick-action-btn confirm" onclick="quickUpdateCommunityEventStatus(${event.id}, 'confirmed')" title="Confirm Event">✓</button>` : ''}
                        ${event.status === 'confirmed' ? `<button class="quick-action-btn complete" onclick="quickUpdateCommunityEventStatus(${event.id}, 'completed')" title="Mark Complete">✓</button>` : ''}
                        ${event.status !== 'cancelled' ? `<button class="quick-action-btn cancel" onclick="quickUpdateCommunityEventStatus(${event.id}, 'cancelled')" title="Cancel Event">✗</button>` : ''}
                    </div>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" onclick="viewCommunityEvent(${event.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" onclick="editCommunityEvent(${event.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="deleteCommunityEvent(${event.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
        
        console.log('Community events table updated with', events.length, 'events');
        console.log('Table body now has', tableBody.children.length, 'rows');
    }

    function displayCommunityEventsError(message) {
        const tableBody = document.getElementById('communityEventsTableBody');
        if (tableBody) {
            tableBody.innerHTML = `<tr><td colspan="8" class="no-data">${message}</td></tr>`;
        }
    }

    function updateCommunityEventsCounts(plannedCount, confirmedCount, totalCount) {
        const plannedElement = document.getElementById('communityPlannedCount');
        const confirmedElement = document.getElementById('communityConfirmedCount');
        const totalElement = document.getElementById('communityTotalCount');
        
        if (plannedElement) {
            plannedElement.textContent = plannedCount;
        }
        if (confirmedElement) {
            confirmedElement.textContent = confirmedCount;
        }
        if (totalElement) {
            totalElement.textContent = `(${totalCount} total events)`;
        }
    }

    // Community events filtering functions
    function filterCommunityEventsData() {
        const searchTerm = document.getElementById('communitySearchInput').value.toLowerCase();
        const dateFrom = document.getElementById('communityDateFrom').value;
        const dateTo = document.getElementById('communityDateTo').value;
        const statusFilter = document.getElementById('communityStatusFilter').value;

        filteredCommunityEventsData = allCommunityEventsData.filter(event => {
            // Search filter
            const matchesSearch = !searchTerm ||
                (event.name && event.name.toLowerCase().includes(searchTerm)) ||
                (event.location && event.location.toLowerCase().includes(searchTerm));

            // Date filter
            let matchesDate = true;
            if (dateFrom || dateTo) {
                const eventDate = new Date(event.date);
                if (dateFrom) {
                    const fromDate = new Date(dateFrom);
                    matchesDate = matchesDate && eventDate >= fromDate;
                }
                if (dateTo) {
                    const toDate = new Date(dateTo);
                    toDate.setHours(23, 59, 59, 999); // Include the entire day
                    matchesDate = matchesDate && eventDate <= toDate;
                }
            }

            // Status filter
            const matchesStatus = !statusFilter || event.status === statusFilter;

            return matchesSearch && matchesDate && matchesStatus;
        });

        displayCommunityEvents(filteredCommunityEventsData);
        updateCommunityEventsCounts(
            filteredCommunityEventsData.filter(e => e.status === 'planned').length,
            filteredCommunityEventsData.filter(e => e.status === 'confirmed').length,
            filteredCommunityEventsData.length
        );
    }

    function clearCommunityEventsFilters() {
        document.getElementById('communitySearchInput').value = '';
        document.getElementById('communityDateFrom').value = '';
        document.getElementById('communityDateTo').value = '';
        document.getElementById('communityStatusFilter').value = '';

        // Show all data
        filteredCommunityEventsData = [...allCommunityEventsData];
        displayCommunityEvents(filteredCommunityEventsData);
        updateCommunityEventsCounts(
            filteredCommunityEventsData.filter(e => e.status === 'planned').length,
            filteredCommunityEventsData.filter(e => e.status === 'confirmed').length,
            filteredCommunityEventsData.length
        );
    }

    // Community Events Status Workflow Functions
    let selectedCommunityEvents = [];

    function toggleAllCommunitySelection() {
        const selectAllCheckbox = document.getElementById('selectAllCommunity');
        const checkboxes = document.querySelectorAll('.community-checkbox');
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = selectAllCheckbox.checked;
        });
        
        updateSelectedCommunityEvents();
    }

    function updateSelectedCommunityEvents() {
        const checkboxes = document.querySelectorAll('.community-checkbox:checked');
        selectedCommunityEvents = Array.from(checkboxes).map(cb => parseInt(cb.value));
        
        // Update action buttons visibility
        const confirmBtn = document.getElementById('confirmSelectedCommunityBtn');
        const completeBtn = document.getElementById('completeSelectedCommunityBtn');
        
        if (selectedCommunityEvents.length > 0) {
            confirmBtn.style.display = 'inline-block';
            completeBtn.style.display = 'inline-block';
            
            // Update button text with count
            confirmBtn.innerHTML = `<i class="fas fa-check"></i> Confirm Selected (${selectedCommunityEvents.length})`;
            completeBtn.innerHTML = `<i class="fas fa-check-circle"></i> Mark Complete (${selectedCommunityEvents.length})`;
        } else {
            confirmBtn.style.display = 'none';
            completeBtn.style.display = 'none';
        }
    }

    async function quickUpdateCommunityEventStatus(eventId, newStatus) {
        try {
            // Get the event data first
            const response = await fetch(`api/community_events.php?id=${eventId}`);
            const data = await response.json();

            if (!data.success || !data.data) {
                alert('Error loading event data');
                return;
            }

            const event = data.data[0];
            
            // Update the status
            const updateData = {
                id: eventId,
                name: event.name,
                date: event.date,
                time: event.time,
                location: event.location,
                status: newStatus,
                description: event.description
            };

            const updateResponse = await fetch('api/community_events.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            const updateResult = await updateResponse.json();

            if (updateResult.success) {
                // Show success message
                const statusMessages = {
                    'confirmed': 'Event confirmed successfully!',
                    'completed': 'Event marked as completed!',
                    'cancelled': 'Event cancelled successfully!'
                };
                
                alert(statusMessages[newStatus] || 'Status updated successfully!');
                
                // Reload data to show updated status
                loadCommunityEventsData();
            } else {
                alert('Error updating status: ' + (updateResult.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error updating community event status:', error);
            alert('Error updating status. Please try again.');
        }
    }

    async function confirmSelectedCommunityEvents() {
        if (selectedCommunityEvents.length === 0) {
            alert('Please select events to confirm.');
            return;
        }

        if (confirm(`Are you sure you want to confirm ${selectedCommunityEvents.length} selected event(s)?`)) {
            await bulkUpdateCommunityEventStatus(selectedCommunityEvents, 'confirmed');
        }
    }

    async function completeSelectedCommunityEvents() {
        if (selectedCommunityEvents.length === 0) {
            alert('Please select events to mark as complete.');
            return;
        }

        if (confirm(`Are you sure you want to mark ${selectedCommunityEvents.length} selected event(s) as complete?`)) {
            await bulkUpdateCommunityEventStatus(selectedCommunityEvents, 'completed');
        }
    }

    async function bulkUpdateCommunityEventStatus(eventIds, newStatus) {
        let successCount = 0;
        let errorCount = 0;

        for (const eventId of eventIds) {
            try {
                // Get the event data first
                const response = await fetch(`api/community_events.php?id=${eventId}`);
                const data = await response.json();

                if (!data.success || !data.data) {
                    errorCount++;
                    continue;
                }

                const event = data.data[0];
                
                // Update the status
                const updateData = {
                    id: eventId,
                    name: event.name,
                    date: event.date,
                    time: event.time,
                    location: event.location,
                    status: newStatus,
                    description: event.description
                };

                const updateResponse = await fetch('api/community_events.php', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(updateData)
                });

                const updateResult = await updateResponse.json();

                if (updateResult.success) {
                    successCount++;
                } else {
                    errorCount++;
                }
            } catch (error) {
                console.error(`Error updating event ${eventId}:`, error);
                errorCount++;
            }
        }

        // Show results
        if (successCount > 0 && errorCount === 0) {
            const statusMessages = {
                'confirmed': 'confirmed',
                'completed': 'marked as completed',
                'cancelled': 'cancelled'
            };
            
            alert(`Successfully ${statusMessages[newStatus]} ${successCount} event(s)!`);
        } else if (successCount > 0 && errorCount > 0) {
            alert(`Successfully updated ${successCount} event(s), but ${errorCount} failed.`);
        } else {
            alert(`Failed to update ${errorCount} event(s).`);
        }

        // Clear selection and reload data
        selectedCommunityEvents = [];
        document.getElementById('selectAllCommunity').checked = false;
        loadCommunityEventsData();
    }

    // Community Events CRUD Functions
    async function showAddCommunityEventModal() {
        console.log('showAddCommunityEventModal called');
        
        const modalHtml = `
            <div class="modal-overlay" id="addCommunityEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Add Community Event</h3>
                        <button class="modal-close" onclick="closeAddCommunityEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="addCommunityEventForm">
                            <div class="form-group">
                                <label for="communityEventName">Event Name *</label>
                                <input type="text" id="communityEventName" name="name" required>
                            </div>
                            <div class="form-group">
                                <label for="communityEventDate">Date *</label>
                                <input type="date" id="communityEventDate" name="date" required>
                            </div>
                            <div class="form-group">
                                <label for="communityEventTime">Time *</label>
                                <input type="time" id="communityEventTime" name="time" required>
                            </div>
                            <div class="form-group">
                                <label for="communityEventLocation">Location *</label>
                                <input type="text" id="communityEventLocation" name="location" required>
                            </div>
                            <div class="form-group">
                                <label for="communityEventStatus">Status *</label>
                                <select id="communityEventStatus" name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="planned">Planned</option>
                                    <option value="confirmed">Confirmed</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="communityEventDescription">Description</label>
                                <textarea id="communityEventDescription" name="description" rows="3" placeholder="Enter event description"></textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeAddCommunityEventModal()">Cancel</button>
                        <button type="button" class="btn btn-orange" onclick="saveCommunityEvent()">Add Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Set tomorrow's date as default
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('communityEventDate').value = tomorrow.toISOString().split('T')[0];
        
        // Set default time to 10:00 AM
        document.getElementById('communityEventTime').value = '10:00';
    }

    function closeAddCommunityEventModal() {
        const modal = document.getElementById('addCommunityEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function saveCommunityEvent() {
        console.log('saveCommunityEvent called');
        
        const form = document.getElementById('addCommunityEventForm');
        if (!form) {
            alert('Form not found');
            return;
        }
        
        const formData = new FormData(form);

        const eventData = {
            name: formData.get('name'),
            date: formData.get('date'),
            time: formData.get('time'),
            location: formData.get('location'),
            status: formData.get('status'),
            description: formData.get('description').trim() || null
        };

        console.log('Saving event data:', eventData);

        try {
            const response = await fetch('api/community_events.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(eventData)
            });

            const data = await response.json();
            console.log('Save response:', data);

            if (data.success) {
                alert('Community event added successfully!');
                closeAddCommunityEventModal();
                
                // Clear any filters to show the new event
                const searchInput = document.getElementById('communitySearchInput');
                const dateFrom = document.getElementById('communityDateFrom');
                const dateTo = document.getElementById('communityDateTo');
                const statusFilter = document.getElementById('communityStatusFilter');
                
                if (searchInput) searchInput.value = '';
                if (dateFrom) dateFrom.value = '';
                if (dateTo) dateTo.value = '';
                if (statusFilter) statusFilter.value = '';
                
                // Force refresh the data
                console.log('Refreshing community events data after adding new event...');
                await loadCommunityEventsData();
                
                console.log('Community event saved and table refreshed');
            } else {
                alert('Error adding event: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error adding community event:', error);
            alert('Error adding event. Please try again.');
        }
    }

    async function viewCommunityEvent(eventId) {
        try {
            const response = await fetch(`api/community_events.php?id=${eventId}`);
            const data = await response.json();

            if (data.success && data.data) {
                const event = data.data[0];
                showCommunityEventViewModal(event);
            } else {
                alert('Error loading community event details');
            }
        } catch (error) {
            console.error('Error viewing community event:', error);
            alert('Error loading community event details');
        }
    }

    function showCommunityEventViewModal(event) {
        const modalHtml = `
            <div class="modal-overlay" id="viewCommunityEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>View Community Event</h3>
                        <button class="modal-close" onclick="closeViewCommunityEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="view-details">
                            <div class="detail-row">
                                <label>Event Name:</label>
                                <span>${event.name || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Date:</label>
                                <span>${formatDate(event.date)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Time:</label>
                                <span>${formatTime(event.time)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Location:</label>
                                <span>${event.location || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Status:</label>
                                <span class="status-badge ${getStatusClass(event.status)}">${event.status}</span>
                            </div>
                            <div class="detail-row">
                                <label>Description:</label>
                                <span>${event.description || '-'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Created:</label>
                                <span>${formatDate(event.created_at)}</span>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeViewCommunityEventModal()">Close</button>
                        <button type="button" class="btn btn-orange" onclick="editCommunityEvent(${event.id})">Edit Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function closeViewCommunityEventModal() {
        const modal = document.getElementById('viewCommunityEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function editCommunityEvent(eventId) {
        try {
            const response = await fetch(`api/community_events.php?id=${eventId}`);
            const data = await response.json();

            if (data.success && data.data) {
                const event = data.data[0];
                showCommunityEventEditModal(event);
            } else {
                alert('Error loading community event details');
            }
        } catch (error) {
            console.error('Error editing community event:', error);
            alert('Error loading community event details');
        }
    }

    async function showCommunityEventEditModal(event) {
        const modalHtml = `
            <div class="modal-overlay" id="editCommunityEventModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Edit Community Event</h3>
                        <button class="modal-close" onclick="closeEditCommunityEventModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="editCommunityEventForm">
                            <input type="hidden" id="editCommunityEventId" value="${event.id}">
                            <div class="form-group">
                                <label for="editCommunityEventName">Event Name *</label>
                                <input type="text" id="editCommunityEventName" name="name" value="${event.name || ''}" required>
                            </div>
                            <div class="form-group">
                                <label for="editCommunityEventDate">Date *</label>
                                <input type="date" id="editCommunityEventDate" name="date" value="${event.date}" required>
                            </div>
                            <div class="form-group">
                                <label for="editCommunityEventTime">Time *</label>
                                <input type="time" id="editCommunityEventTime" name="time" value="${event.time}" required>
                            </div>
                            <div class="form-group">
                                <label for="editCommunityEventLocation">Location *</label>
                                <input type="text" id="editCommunityEventLocation" name="location" value="${event.location || ''}" required>
                            </div>
                            <div class="form-group">
                                <label for="editCommunityEventStatus">Status *</label>
                                <select id="editCommunityEventStatus" name="status" required>
                                    <option value="">Select Status</option>
                                    <option value="planned" ${event.status === 'planned' ? 'selected' : ''}>Planned</option>
                                    <option value="confirmed" ${event.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="completed" ${event.status === 'completed' ? 'selected' : ''}>Completed</option>
                                    <option value="cancelled" ${event.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editCommunityEventDescription">Description</label>
                                <textarea id="editCommunityEventDescription" name="description" rows="3" placeholder="Enter event description">${event.description || ''}</textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-gray" onclick="closeEditCommunityEventModal()">Cancel</button>
                        <button type="button" class="btn btn-orange" onclick="updateCommunityEvent()">Update Event</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function closeEditCommunityEventModal() {
        const modal = document.getElementById('editCommunityEventModal');
        if (modal) {
            modal.remove();
        }
    }

    async function updateCommunityEvent() {
        const form = document.getElementById('editCommunityEventForm');
        const formData = new FormData(form);
        const eventId = document.getElementById('editCommunityEventId').value;

        const eventData = {
            id: eventId,
            name: formData.get('name'),
            date: formData.get('date'),
            time: formData.get('time'),
            location: formData.get('location'),
            status: formData.get('status'),
            description: formData.get('description').trim() || null
        };

        try {
            const response = await fetch('api/community_events.php', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(eventData)
            });

            const data = await response.json();

            if (data.success) {
                alert('Community event updated successfully!');
                closeEditCommunityEventModal();
                loadCommunityEventsData();
            } else {
                alert('Error updating event: ' + (data.error || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error updating community event:', error);
            alert('Error updating event. Please try again.');
        }
    }
    async function deleteCommunityEvent(eventId) {
        if (confirm('Are you sure you want to delete this community event? This action cannot be undone.')) {
            try {
                const response = await fetch(`api/community_events.php?id=${eventId}`, {
                    method: 'DELETE'
                });
                const data = await response.json();

                if (data.success) {
                    alert('Community event deleted successfully');
                    loadCommunityEventsData();
                } else {
                    alert('Error deleting event: ' + (data.error || 'Unknown error'));
                }
            } catch (error) {
                console.error('Error deleting community event:', error);
                alert('Error deleting event');
            }
        }
    }

    async function exportCommunityEventsData() {
        console.log('exportCommunityEventsData called');
        try {
            // Export filtered data if filters are applied, otherwise export all data
            const dataToExport = filteredCommunityEventsData.length > 0 ? filteredCommunityEventsData : allCommunityEventsData;
            console.log('Data to export:', dataToExport);

            if (dataToExport.length === 0) {
                alert('No data to export');
                return;
            }

            const csv = convertCommunityEventsToCSV(dataToExport);
            console.log('CSV data:', csv);

            const blob = new Blob([csv], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `community_events_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            alert('Community events data exported successfully!');
        } catch (error) {
            console.error('Error exporting community events data:', error);
            alert('Error exporting data. Please try again.');
        }
    }

    function convertCommunityEventsToCSV(data) {
        if (data.length === 0) return '';

        const headers = ['Event Name', 'Date', 'Time', 'Location', 'Status', 'Description'];
        const csvRows = [headers.join(',')];

        data.forEach(event => {
            const row = [
                `"${event.name || ''}"`,
                `"${event.date || ''}"`,
                `"${event.time || ''}"`,
                `"${event.location || ''}"`,
                `"${event.status || ''}"`,
                `"${event.description || ''}"`
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }

    // Global chart instances
    let revenueChart = null;
    let financialTrendChart = null;
    let memberGrowthChart = null;
    let eventStatusChart = null;
    let attendanceTrendChart = null;
    let weeklyChart = null;
    let paymentMethodsChart = null;
    let dailyChart = null;

    // Reports Functions
    function showMainDashboard() {
        console.log('=== showMainDashboard called ===');
        console.log('Current active section before:', document.querySelector('.content-section.active')?.id);
        console.trace('showMainDashboard call stack');
        
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show dashboard section
        const dashboardSection = document.getElementById('dashboard');
        if (dashboardSection) {
            dashboardSection.classList.add('active');
            console.log('Dashboard section activated');
        }

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = 'Dashboard';
        }

        // Update active nav item
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.classList.remove('active');
        });
        const dashboardLink = document.querySelector('.nav-link[href="#"]');
        if (dashboardLink) {
            dashboardLink.classList.add('active');
        }
    }

    function showReportsMain() {
        console.log('=== showReportsMain called ===');
        console.log('Current active section before:', document.querySelector('.content-section.active')?.id);
        
        // Hide all sections
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.remove('active');
        });

        // Show reports section
        const reportsSection = document.getElementById('reports');
        if (reportsSection) {
            reportsSection.classList.add('active');
            console.log('Reports section activated');
        } else {
            console.error('Reports section not found!');
        }

        // Hide all report sections
        const reportSections = document.querySelectorAll('.report-section');
        reportSections.forEach(section => {
            section.style.display = 'none';
        });

        // Show main reports categories
        const reportsCategories = document.querySelector('.reports-categories');
        if (reportsCategories) {
            reportsCategories.style.display = 'grid';
            console.log('Reports categories shown');
        } else {
            console.error('Reports categories not found!');
        }

        // Show overview
        const reportsOverview = document.querySelector('.reports-overview');
        if (reportsOverview) {
            reportsOverview.style.display = 'grid';
            console.log('Reports overview shown');
        } else {
            console.error('Reports overview not found!');
        }
        
        console.log('Current active section after:', document.querySelector('.content-section.active')?.id);
        console.log('=== showReportsMain completed ===');

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = 'Analytics & Reports';
        }

        // Load overview data immediately
        loadReportsOverview();
        
        // Also load financial data for the overview cards
        loadFinancialOverviewData();
    }

    async function loadReportsOverview() {
        try {
            console.log('=== LOADING REPORTS OVERVIEW ===');
            
            // Load financial data
            const financialResponse = await fetch('api/reports.php?type=financial');
            const financialData = await financialResponse.json();
            
            console.log('Financial data received:', financialData);
            
            if (financialData.success) {
                const summary = financialData.data.summary || financialData.data;
                const growth = financialData.data.growth || {};
                
                console.log('Summary:', summary);
                console.log('Growth:', growth);
                
                // Update overview cards
                const overviewRevenue = document.getElementById('overviewRevenue');
                const revenueTrend = document.getElementById('revenueTrend');
                
                if (overviewRevenue) {
                    overviewRevenue.textContent = formatCurrency(summary.total);
                    console.log('Updated overviewRevenue:', formatCurrency(summary.total));
                } else {
                    console.error('overviewRevenue element not found');
                }
                
                if (revenueTrend) {
                    revenueTrend.innerHTML = formatGrowth(growth.total);
                    console.log('Updated revenueTrend:', formatGrowth(growth.total));
                } else {
                    console.error('revenueTrend element not found');
                }
                
                // Update all financial cards
                updateFinancialCards(summary, growth);
            } else {
                console.error('Financial data failed:', financialData.error);
            }

            // Load membership data
            try {
                const membershipResponse = await fetch('api/reports.php?type=membership');
                const membershipData = await membershipResponse.json();
                
                if (membershipData.success) {
                    const membersElement = document.getElementById('overviewMembers');
                    if (membersElement) {
                        membersElement.textContent = membershipData.data.active || 0;
                        console.log('Updated overviewMembers:', membershipData.data.active || 0);
                    } else {
                        console.error('overviewMembers element not found');
                    }
                }
            } catch (error) {
                console.error('Error loading membership data:', error);
            }

            // Load events data
            try {
                const eventsResponse = await fetch('api/reports.php?type=events');
                const eventsData = await eventsResponse.json();
                
                if (eventsData.success) {
                    const eventsElement = document.getElementById('overviewEvents');
                    if (eventsElement) {
                        const upcomingEvents = eventsData.data.status_distribution?.find(s => s.status === 'planned')?.count || 0;
                        eventsElement.textContent = upcomingEvents;
                        console.log('Updated overviewEvents:', upcomingEvents);
                    } else {
                        console.error('overviewEvents element not found');
                    }
                }
            } catch (error) {
                console.error('Error loading events data:', error);
            }

            // Load attendance data
            try {
                const attendanceResponse = await fetch('api/reports.php?type=attendance');
                const attendanceData = await attendanceResponse.json();
                
                if (attendanceData.success) {
                    const attendanceElement = document.getElementById('overviewAttendance');
                    if (attendanceElement) {
                        attendanceElement.textContent = Math.round(attendanceData.data.avg_attendance || 0);
                        console.log('Updated overviewAttendance:', Math.round(attendanceData.data.avg_attendance || 0));
                    }
                }
            } catch (error) {
                console.error('Error loading attendance data:', error);
            }

            console.log('=== REPORTS OVERVIEW LOADED ===');

        } catch (error) {
            console.error('Error loading overview data:', error);
        }
    }

    function updateFinancialCards(summary, growth) {
        console.log('Updating financial cards...');
        
        // Update all financial card elements
        const cardUpdates = [
            { id: 'tithesAmount', value: summary.tithes },
            { id: 'offeringsAmount', value: summary.offerings },
            { id: 'duesAmount', value: summary.dues },
            { id: 'specialAmount', value: summary.special },
            { id: 'reportsDuesAmount', value: summary.dues },
            { id: 'reportsSpecialAmount', value: summary.special }
        ];
        
        cardUpdates.forEach(({ id, value }) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = formatCurrency(value);
                console.log(`Updated ${id}: ${formatCurrency(value)}`);
            } else {
                console.error(`Element not found: ${id}`);
            }
        });
        
        // Update transaction counts (only for elements that exist)
        const countUpdates = [
            { id: 'tithesCount', value: summary.tithe_count || 0 },
            { id: 'offeringsCount', value: summary.offering_count || 0 },
            { id: 'reportsDuesCount', value: summary.dues_count || 0 },
            { id: 'reportsSpecialCount', value: summary.special_count || 0 }
        ];
        
        countUpdates.forEach(({ id, value }) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
                console.log(`Updated ${id}: ${value}`);
            } else {
                console.log(`Element not found (skipping): ${id}`);
            }
        });
        
        // Update growth trends (only for elements that exist)
        const trendUpdates = [
            { id: 'tithesTrend', value: growth.tithes },
            { id: 'offeringsTrend', value: growth.offerings },
            { id: 'reportsDuesTrend', value: growth.dues },
            { id: 'reportsSpecialTrend', value: growth.special }
        ];
        
        trendUpdates.forEach(({ id, value }) => {
            const element = document.getElementById(id);
            if (element) {
                element.innerHTML = formatGrowth(value);
                console.log(`Updated ${id}: ${formatGrowth(value)}`);
            } else {
                console.log(`Element not found (skipping): ${id}`);
            }
        });
    }

    async function loadFinancialOverviewData() {
        try {
            console.log('Loading financial overview data...');
            const response = await fetch('api/reports.php?type=financial');
            const data = await response.json();
            
            console.log('Financial overview data received:', data);
            
            if (data.success) {
                const summary = data.data.summary || data.data;
                const growth = data.data.growth || {};
                
                console.log('Summary:', summary);
                console.log('Growth:', growth);
                
                // Update the overview cards in the main dashboard
                document.getElementById('overviewRevenue').textContent = formatCurrency(summary.total);
                document.getElementById('revenueTrend').innerHTML = formatGrowth(growth.total);
                
                // Update the financial category cards
                document.getElementById('financialTotal').textContent = formatCurrency(summary.total);
                document.getElementById('financialGrowth').innerHTML = formatGrowth(growth.total);
                
                // Also update the individual financial cards
                document.getElementById('tithesAmount').textContent = formatCurrency(summary.tithes);
                document.getElementById('offeringsAmount').textContent = formatCurrency(summary.offerings);
                document.getElementById('duesAmount').textContent = formatCurrency(summary.dues);
                document.getElementById('specialAmount').textContent = formatCurrency(summary.special);
                
                // Update reports section cards
                document.getElementById('reportsDuesAmount').textContent = formatCurrency(summary.dues);
                document.getElementById('reportsSpecialAmount').textContent = formatCurrency(summary.special);
                
                // Update transaction counts (only for elements that exist)
                const tithesCountEl = document.getElementById('tithesCount');
                if (tithesCountEl) tithesCountEl.textContent = summary.tithe_count || 0;
                
                const offeringsCountEl = document.getElementById('offeringsCount');
                if (offeringsCountEl) offeringsCountEl.textContent = summary.offering_count || 0;
                
                // Update reports section transaction counts
                document.getElementById('reportsDuesCount').textContent = summary.dues_count || 0;
                document.getElementById('reportsSpecialCount').textContent = summary.special_count || 0;
                
                // Update growth trends
                document.getElementById('tithesTrend').innerHTML = formatGrowth(growth.tithes);
                document.getElementById('offeringsTrend').innerHTML = formatGrowth(growth.offerings);
                document.getElementById('duesTrend').innerHTML = formatGrowth(growth.dues);
                document.getElementById('specialTrend').innerHTML = formatGrowth(growth.special);
                
                // Update reports section growth trends
                document.getElementById('reportsDuesTrend').innerHTML = formatGrowth(growth.dues);
                document.getElementById('reportsSpecialTrend').innerHTML = formatGrowth(growth.special);
                
                console.log('Financial overview data updated successfully');
            } else {
                console.error('Failed to load financial data:', data.error);
            }
        } catch (error) {
            console.error('Error loading financial overview data:', error);
        }
    }

    // Test function to manually load data
    window.testLoadData = function() {
        console.log('Testing data loading...');
        loadReportsOverview();
        loadFinancialOverviewData();
    };




    // Test function specifically for dues and special giving
    window.testDuesSpecial = async function() {
        try {
            console.log('Testing dues and special giving data...');
            const response = await fetch('api/reports.php?type=financial');
            const data = await response.json();
            
            console.log('Raw API response:', data);
            
            if (data.success) {
                const summary = data.data.summary;
                console.log('Dues amount:', summary.dues);
                console.log('Special amount:', summary.special);
                console.log('Dues count:', summary.dues_count);
                console.log('Special count:', summary.special_count);
                
                // Test updating the elements
                const duesElement = document.getElementById('duesAmount');
                const specialElement = document.getElementById('specialAmount');
                
                console.log('Dues element found:', duesElement);
                console.log('Special element found:', specialElement);
                
                if (duesElement) {
                    duesElement.textContent = formatCurrency(summary.dues);
                    console.log('Dues element updated to:', duesElement.textContent);
                }
                
                if (specialElement) {
                    specialElement.textContent = formatCurrency(summary.special);
                    console.log('Special element updated to:', specialElement.textContent);
                }
            }
        } catch (error) {
            console.error('Error testing dues and special:', error);
        }
    };

    async function refreshAllReports() {
        // Add loading state
        const refreshBtn = document.querySelector('button[onclick="refreshAllReports()"]');
        const originalText = refreshBtn.innerHTML;
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;

        try {
            await loadReportsOverview();
            // Refresh current report if one is open
            const activeReport = document.querySelector('.report-section.active');
            if (activeReport) {
                const reportType = activeReport.id.replace('-reports', '');
                switch(reportType) {
                    case 'financial':
                        await loadFinancialReport();
                        break;
                    case 'membership':
                        await loadMembershipReport();
                        break;
                    case 'events':
                        await loadEventsReport();
                        break;
                    case 'attendance':
                        await loadAttendanceReport();
                        break;
                }
            }
        } catch (error) {
            console.error('Error refreshing reports:', error);
        } finally {
            // Remove loading state
            refreshBtn.innerHTML = originalText;
            refreshBtn.disabled = false;
        }
    }

    async function exportAllReports() {
        try {
            const reports = ['financial', 'membership', 'events', 'attendance'];
            const promises = reports.map(async (type) => {
                const response = await fetch(`api/reports.php?type=${type}`);
                return { type, data: await response.json() };
            });

            const results = await Promise.all(promises);
            
            // Create combined CSV
            let combinedCSV = 'Report Type,Category,Value\n';
            results.forEach(({ type, data }) => {
                if (data.success) {
                    switch(type) {
                        case 'financial':
                            combinedCSV += `Financial,Tithes,${data.data.tithes}\n`;
                            combinedCSV += `Financial,Offerings,${data.data.offerings}\n`;
                            combinedCSV += `Financial,Dues,${data.data.dues}\n`;
                            combinedCSV += `Financial,Special Giving,${data.data.special}\n`;
                            combinedCSV += `Financial,Total,${data.data.total}\n`;
                            break;
                        case 'membership':
                            combinedCSV += `Membership,Total Members,${data.data.total}\n`;
                            combinedCSV += `Membership,Active Members,${data.data.active}\n`;
                            combinedCSV += `Membership,New This Month,${data.data.new_this_month}\n`;
                            combinedCSV += `Membership,Visitors,${data.data.visitors}\n`;
                            break;
                        case 'events':
                            combinedCSV += `Events,Total Events,${data.data.total}\n`;
                            combinedCSV += `Events,Regular Services,${data.data.regular}\n`;
                            combinedCSV += `Events,Special Events,${data.data.special}\n`;
                            combinedCSV += `Events,Ministry Events,${data.data.ministry}\n`;
                            combinedCSV += `Events,Community Events,${data.data.community}\n`;
                            break;
                        case 'attendance':
                            combinedCSV += `Attendance,Total Services,${data.data.total_services}\n`;
                            combinedCSV += `Attendance,Average Attendance,${data.data.avg_attendance}\n`;
                            combinedCSV += `Attendance,Peak Attendance,${data.data.peak_attendance}\n`;
                            break;
                    }
                }
            });

            downloadCSV(combinedCSV, 'all_reports_combined.csv');
            alert('All reports exported successfully!');
        } catch (error) {
            console.error('Error exporting all reports:', error);
            alert('Error exporting reports. Please try again.');
        }
    }

    function showReportType(type) {
        console.log('showReportType called with type:', type);
        
        // Hide main categories
        const reportsCategories = document.querySelector('.reports-categories');
        if (reportsCategories) {
            reportsCategories.style.display = 'none';
        }

        // Hide all report sections
        const reportSections = document.querySelectorAll('.report-section');
        reportSections.forEach(section => {
            section.style.display = 'none';
        });

        // Show selected report section
        const selectedSection = document.getElementById(`${type}-reports`);
        console.log(`Looking for section: ${type}-reports`);
        console.log('Selected section found:', selectedSection);
        
        if (selectedSection) {
            selectedSection.style.display = 'block';
            selectedSection.classList.add('active');
            console.log(`Showing ${type} reports section`);
        } else {
            console.error(`Section not found: ${type}-reports`);
        }

        // Load report data
        switch(type) {
            case 'financial':
                loadFinancialReport();
                break;
            case 'membership':
                loadMembershipReport();
                break;
            case 'events':
                loadEventsReport();
                break;
            case 'attendance':
                loadAttendanceReport();
                break;
        }
    }

    // Financial Reports
    async function loadFinancialReport() {
        try {
            const dateFrom = document.getElementById('financialDateFrom')?.value || '';
            const dateTo = document.getElementById('financialDateTo')?.value || '';
            
            let url = 'api/reports.php?type=financial';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.success) {
                console.log('Financial report data received:', data.data);
                displayFinancialReport(data.data);
            } else {
                console.error('Error loading financial report:', data.error);
            }
        } catch (error) {
            console.error('Error loading financial report:', error);
        }
    }

    function displayFinancialReport(data) {
        console.log('displayFinancialReport called with data:', data);
        const summary = data.summary || data;
        const growth = data.growth || {};
        console.log('Summary data:', summary);
        console.log('Growth data:', growth);
        
        // Update overview cards
        document.getElementById('tithesAmount').textContent = formatCurrency(summary.tithes);
        document.getElementById('offeringsAmount').textContent = formatCurrency(summary.offerings);
        document.getElementById('duesAmount').textContent = formatCurrency(summary.dues);
        document.getElementById('specialAmount').textContent = formatCurrency(summary.special);

        // Update reports section cards
        document.getElementById('reportsDuesAmount').textContent = formatCurrency(summary.dues);
        document.getElementById('reportsSpecialAmount').textContent = formatCurrency(summary.special);

        // Update transaction counts (only for elements that exist)
        const tithesCountEl = document.getElementById('tithesCount');
        if (tithesCountEl) tithesCountEl.textContent = summary.tithe_count || 0;
        
        const offeringsCountEl = document.getElementById('offeringsCount');
        if (offeringsCountEl) offeringsCountEl.textContent = summary.offering_count || 0;

        // Update reports section transaction counts
        document.getElementById('reportsDuesCount').textContent = summary.dues_count || 0;
        document.getElementById('reportsSpecialCount').textContent = summary.special_count || 0;

        // Update growth trends (only for elements that exist)
        const tithesTrendEl = document.getElementById('tithesTrend');
        if (tithesTrendEl) tithesTrendEl.innerHTML = formatGrowth(growth.tithes);
        
        const offeringsTrendEl = document.getElementById('offeringsTrend');
        if (offeringsTrendEl) offeringsTrendEl.innerHTML = formatGrowth(growth.offerings);

        // Update reports section growth trends
        document.getElementById('reportsDuesTrend').innerHTML = formatGrowth(growth.dues);
        document.getElementById('reportsSpecialTrend').innerHTML = formatGrowth(growth.special);

        // Update KPI cards (reports section)
        document.getElementById('reportsTotalRevenue').textContent = formatCurrency(summary.total);
        document.getElementById('reportsTotalGrowth').innerHTML = formatGrowth(growth.total);
        document.getElementById('reportsTotalTransactions').textContent = summary.total_transactions || 0;
        document.getElementById('reportsAvgTransaction').textContent = formatCurrency(summary.avg_transaction || 0);
        document.getElementById('reportsMaxTransaction').textContent = formatCurrency(summary.max_transaction || 0);
        document.getElementById('reportsMinTransaction').textContent = formatCurrency(summary.min_transaction || 0);

        // Update category stats
        document.getElementById('financialTotal').textContent = formatCurrency(summary.total);
        document.getElementById('financialGrowth').innerHTML = formatGrowth(growth.total);

        // Create charts
        createRevenueChart(summary);
        createFinancialTrendChart(data.trends);
        createWeeklyChart(data.weekly);
        createPaymentMethodsChart(data.payment_methods);
        createDailyChart(data.daily);
        displayTopContributors(data.top_contributors);
    }

    function formatGrowth(growth) {
        if (growth === undefined || growth === null) return '+0%';
        const sign = growth >= 0 ? '+' : '';
        const className = growth >= 0 ? 'positive' : 'negative';
        return `<span class="${className}">${sign}${growth}%</span>`;
    }

    function displayTopContributors(contributors) {
        const tableBody = document.getElementById('contributorsTableBody');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (!contributors || contributors.length === 0) {
            tableBody.innerHTML = '<div class="no-data">No contributor data available</div>';
            return;
        }

        contributors.forEach(contributor => {
            const row = document.createElement('div');
            row.className = 'contributor-row';
            
            const avgGift = contributor.transaction_count > 0 
                ? contributor.total_amount / contributor.transaction_count 
                : 0;

            row.innerHTML = `
                <div class="contributor-name">${contributor.name}</div>
                <div class="contributor-amount">${formatCurrency(contributor.total_amount)}</div>
                <div class="contributor-count">${contributor.transaction_count}</div>
                <div class="contributor-avg">${formatCurrency(avgGift)}</div>
            `;
            
            tableBody.appendChild(row);
        });
    }

    function createWeeklyChart(weeklyData) {
        const ctx = document.getElementById('weeklyChart');
        if (!ctx) return;

        if (weeklyChart) {
            weeklyChart.destroy();
        }

        if (!weeklyData || weeklyData.length === 0) {
            ctx.parentElement.innerHTML = '<div class="chart-placeholder">No weekly data available</div>';
            return;
        }

        const labels = weeklyData.map(w => `Week ${w.week_number}`);
        const totalData = weeklyData.map(w => parseFloat(w.total));

        weeklyChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Weekly Revenue',
                    data: totalData,
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Week ${context.label}: ${formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });
    }
    function createPaymentMethodsChart(paymentMethods) {
        const ctx = document.getElementById('paymentMethodsChart');
        if (!ctx) return;

        if (paymentMethodsChart) {
            paymentMethodsChart.destroy();
        }

        if (!paymentMethods || paymentMethods.length === 0) {
            ctx.parentElement.innerHTML = '<div class="chart-placeholder">No payment method data available</div>';
            return;
        }

        const labels = paymentMethods.map(p => p.payment_method);
        const data = paymentMethods.map(p => parseFloat(p.total_amount));

        paymentMethodsChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: [
                        'rgba(76, 175, 80, 0.8)',
                        'rgba(33, 150, 243, 0.8)',
                        'rgba(255, 152, 0, 0.8)',
                        'rgba(156, 39, 176, 0.8)',
                        'rgba(244, 67, 54, 0.8)'
                    ],
                    borderColor: [
                        'rgba(76, 175, 80, 1)',
                        'rgba(33, 150, 243, 1)',
                        'rgba(255, 152, 0, 1)',
                        'rgba(156, 39, 176, 1)',
                        'rgba(244, 67, 54, 1)'
                    ],
                    borderWidth: 2,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12,
                                weight: '500'
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${context.label}: ${formatCurrency(value)} (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }

    function createDailyChart(dailyData) {
        const ctx = document.getElementById('dailyChart');
        if (!ctx) return;

        if (dailyChart) {
            dailyChart.destroy();
        }

        if (!dailyData || dailyData.length === 0) {
            ctx.parentElement.innerHTML = '<div class="chart-placeholder">No daily data available</div>';
            return;
        }

        const labels = dailyData.map(d => new Date(d.date).toLocaleDateString());
        const data = dailyData.map(d => parseFloat(d.total));

        dailyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Daily Revenue',
                    data: data,
                    borderColor: 'rgba(102, 126, 234, 1)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(102, 126, 234, 1)',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Revenue: ${formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Date',
                            font: {
                                size: 12,
                                weight: '600'
                            }
                        },
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Amount ($)',
                            font: {
                                size: 12,
                                weight: '600'
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: function(value) {
                                return formatCurrency(value);
                            }
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
    }

    function createRevenueChart(data) {
        const ctx = document.getElementById('revenueChart');
        if (!ctx) return;

        // Destroy existing chart
        if (revenueChart) {
            revenueChart.destroy();
        }

        revenueChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Tithes', 'Offerings', 'Dues', 'Special Giving'],
                datasets: [{
                    data: [data.tithes, data.offerings, data.dues, data.special],
                    backgroundColor: [
                        'rgba(76, 175, 80, 0.8)',
                        'rgba(33, 150, 243, 0.8)',
                        'rgba(255, 152, 0, 0.8)',
                        'rgba(156, 39, 176, 0.8)'
                    ],
                    borderColor: [
                        'rgba(76, 175, 80, 1)',
                        'rgba(33, 150, 243, 1)',
                        'rgba(255, 152, 0, 1)',
                        'rgba(156, 39, 176, 1)'
                    ],
                    borderWidth: 2,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 14,
                                weight: '500'
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${context.label}: ${formatCurrency(value)} (${percentage}%)`;
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }

    function createFinancialTrendChart(trends) {
        const ctx = document.getElementById('financialTrendChart');
        if (!ctx) return;

        // Destroy existing chart
        if (financialTrendChart) {
            financialTrendChart.destroy();
        }

        if (!trends || trends.length === 0) {
            ctx.parentElement.innerHTML = '<div class="chart-placeholder">No data available</div>';
            return;
        }

        const labels = trends.map(t => t.month);
        const totalData = trends.map(t => parseFloat(t.total));
        const tithesData = trends.map(t => parseFloat(t.tithes));
        const offeringsData = trends.map(t => parseFloat(t.offerings));
        const duesData = trends.map(t => parseFloat(t.dues));
        const specialData = trends.map(t => parseFloat(t.special));

        financialTrendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Total Revenue',
                        data: totalData,
                        borderColor: 'rgba(102, 126, 234, 1)',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: 'rgba(102, 126, 234, 1)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 8
                    },
                    {
                        label: 'Tithes',
                        data: tithesData,
                        borderColor: 'rgba(76, 175, 80, 1)',
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Offerings',
                        data: offeringsData,
                        borderColor: 'rgba(33, 150, 243, 1)',
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Dues',
                        data: duesData,
                        borderColor: 'rgba(255, 152, 0, 1)',
                        backgroundColor: 'rgba(255, 152, 0, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Special Giving',
                        data: specialData,
                        borderColor: 'rgba(156, 39, 176, 1)',
                        backgroundColor: 'rgba(156, 39, 176, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12,
                                weight: '500'
                            }
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Month',
                            font: {
                                size: 14,
                                weight: '600'
                            }
                        },
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Amount ($)',
                            font: {
                                size: 14,
                                weight: '600'
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                            callback: function(value) {
                                return formatCurrency(value);
                            }
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
    }

    function toggleChartType(type) {
        if (revenueChart) {
            revenueChart.config.type = type;
            revenueChart.update();
        }
    }

    function toggleTrendPeriod(period) {
        // This would filter the data based on the selected period
        console.log('Toggle trend period:', period);
        // Implementation would depend on your data structure
    }

    function updateFinancialReports() {
        loadFinancialReport();
    }

    function clearFinancialFilters() {
        document.getElementById('financialDateFrom').value = '';
        document.getElementById('financialDateTo').value = '';
        loadFinancialReport();
    }

    // Membership Reports
    async function loadMembershipReport() {
        try {
            console.log('=== LOADING MEMBERSHIP REPORT ===');
            const response = await fetch('api/reports.php?type=membership');
            const data = await response.json();
            
            console.log('Membership data received:', data);

            if (data.success) {
                console.log('Membership data success, displaying...');
                displayMembershipReport(data.data);
            } else {
                console.error('Error loading membership report:', data.error);
            }
        } catch (error) {
            console.error('Error loading membership report:', error);
        }
    }

    function displayMembershipReport(data) {
        console.log('displayMembershipReport called with data:', data);
        
        // Update member statistics (reports section)
        const reportsTotalMembersEl = document.getElementById('reportsTotalMembers');
        const reportsActiveMembersEl = document.getElementById('reportsActiveMembers');
        const reportsNewMembersEl = document.getElementById('reportsNewMembers');
        const reportsVisitorsEl = document.getElementById('reportsVisitors');
        
        console.log('Reports elements found:', {
            reportsTotalMembers: !!reportsTotalMembersEl,
            reportsActiveMembers: !!reportsActiveMembersEl,
            reportsNewMembers: !!reportsNewMembersEl,
            reportsVisitors: !!reportsVisitorsEl
        });
        
        if (reportsTotalMembersEl) {
            reportsTotalMembersEl.textContent = data.total;
            console.log('Updated reportsTotalMembers:', data.total);
        } else {
            console.error('reportsTotalMembers element not found');
        }
        
        if (reportsActiveMembersEl) {
            reportsActiveMembersEl.textContent = data.active;
            console.log('Updated reportsActiveMembers:', data.active);
        } else {
            console.error('reportsActiveMembers element not found');
        }
        
        if (reportsNewMembersEl) {
            reportsNewMembersEl.textContent = data.new_this_month;
            console.log('Updated reportsNewMembers:', data.new_this_month);
        } else {
            console.error('reportsNewMembers element not found');
        }
        
        if (reportsVisitorsEl) {
            reportsVisitorsEl.textContent = data.visitors;
            console.log('Updated reportsVisitors:', data.visitors);
        } else {
            console.error('reportsVisitors element not found');
        }

        // Store growth data globally for chart toggles
        window.currentMemberGrowthData = data.growth;
        
        // Create member growth chart
        createMemberGrowthChart(data.growth);
        console.log('=== MEMBERSHIP REPORT DISPLAYED ===');
    }

    function createMemberGrowthChart(growth) {
        console.log('createMemberGrowthChart called with growth data:', growth);
        const canvas = document.getElementById('memberGrowthChart');
        console.log('Canvas element found:', canvas);
        
        if (!canvas) {
            console.error('memberGrowthChart canvas not found');
            return;
        }

        // Destroy existing chart if it exists
        if (window.memberGrowthChartInstance) {
            window.memberGrowthChartInstance.destroy();
            window.memberGrowthChartInstance = null;
        }

        // Prepare data
        if (!growth || growth.length === 0) {
            // Show empty state
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#9CA3AF';
            ctx.font = '16px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No membership growth data available', canvas.width / 2, canvas.height / 2 - 10);
            ctx.fillStyle = '#6B7280';
            ctx.font = '12px Inter, sans-serif';
            ctx.fillText('Growth data will appear as new members join', canvas.width / 2, canvas.height / 2 + 15);
            return;
        }

        // Format data for Chart.js
        const labels = growth.map(item => {
            const date = new Date(item.month + '-01');
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        
        const data = growth.map(item => item.new_members);
        
        // Create professional Chart.js chart
        const initialConfig = {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'New Members',
                    data: data,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#5a6fd8',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: '#667eea',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false,
                        titleFont: {
                            family: 'Inter',
                            size: 14,
                            weight: '600'
                        },
                        bodyFont: {
                            family: 'Inter',
                            size: 13
                        },
                        callbacks: {
                            title: function(context) {
                                return context[0].label;
                            },
                            label: function(context) {
                                return `New Members: ${context.parsed.y}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6B7280',
                            font: {
                                family: 'Inter',
                                size: 11
                            }
                        }
                    },
                    y: {
                        display: true,
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(107, 114, 128, 0.1)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#6B7280',
                            font: {
                                family: 'Inter',
                                size: 11
                            },
                            callback: function(value) {
                                return Number.isInteger(value) ? value : null;
                            }
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                elements: {
                    point: {
                        hoverBorderWidth: 3
                    }
                }
            }
        };

        window.memberGrowthChartInstance = new Chart(canvas, initialConfig);

        // Add chart type toggle buttons
        addMemberGrowthChartControls();
    }

    function addMemberGrowthChartControls() {
        const chartContainer = document.getElementById('memberGrowthChart').closest('.growth-chart');
        if (!chartContainer) return;

        // Remove existing controls
        const existingControls = chartContainer.querySelector('.chart-controls');
        if (existingControls) {
            existingControls.remove();
        }

        // Create controls
        const controls = document.createElement('div');
        controls.className = 'chart-controls';
        controls.innerHTML = `
            <div class="chart-type-buttons">
                <button class="chart-type-btn active" onclick="toggleMemberGrowthChartType('line')" data-type="line">
                    <i class="fas fa-chart-line"></i> Line
                </button>
                <button class="chart-type-btn" onclick="toggleMemberGrowthChartType('bar')" data-type="bar">
                    <i class="fas fa-chart-bar"></i> Bar
                </button>
                <button class="chart-type-btn" onclick="toggleMemberGrowthChartType('area')" data-type="area">
                    <i class="fas fa-chart-area"></i> Area
                </button>
            </div>
        `;
        
        chartContainer.appendChild(controls);
    }
    function toggleMemberGrowthChartType(type) {
        if (!window.memberGrowthChartInstance) return;

        // Update button states
        document.querySelectorAll('.chart-type-buttons .chart-type-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-type="${type}"]`).classList.add('active');

        // Destroy existing chart
        window.memberGrowthChartInstance.destroy();
        window.memberGrowthChartInstance = null;

        // Wait a moment then recreate with new type
        setTimeout(() => {
            const canvas = document.getElementById('memberGrowthChart');
            if (!canvas) return;

            // Get the original data
            const growth = window.currentMemberGrowthData || [];
            if (growth.length === 0) return;

            const labels = growth.map(item => {
                const date = new Date(item.month + '-01');
                return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
            });
            
            const data = growth.map(item => item.new_members);

            // Create chart configuration based on type
            const baseConfig = {
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'New Members',
                        data: data,
                        borderColor: '#667eea',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 3,
                        fill: type === 'area',
                        tension: type === 'bar' ? 0 : 0.4,
                        pointBackgroundColor: '#667eea',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2,
                        pointRadius: 6,
                        pointHoverRadius: 8,
                        pointHoverBackgroundColor: '#5a6fd8',
                        pointHoverBorderColor: '#ffffff',
                        pointHoverBorderWidth: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            titleColor: '#ffffff',
                            bodyColor: '#ffffff',
                            borderColor: '#667eea',
                            borderWidth: 1,
                            cornerRadius: 8,
                            displayColors: false,
                            titleFont: {
                                family: 'Inter',
                                size: 14,
                                weight: '600'
                            },
                            bodyFont: {
                                family: 'Inter',
                                size: 13
                            },
                            callbacks: {
                                title: function(context) {
                                    return context[0].label;
                                },
                                label: function(context) {
                                    return `New Members: ${context.parsed.y}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            display: true,
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#6B7280',
                                font: {
                                    family: 'Inter',
                                    size: 11
                                }
                            }
                        },
                        y: {
                            display: true,
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(107, 114, 128, 0.1)',
                                drawBorder: false
                            },
                            ticks: {
                                color: '#6B7280',
                                font: {
                                    family: 'Inter',
                                    size: 11
                                },
                                callback: function(value) {
                                    return Number.isInteger(value) ? value : null;
                                }
                            }
                        }
                    },
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    },
                    elements: {
                        point: {
                            hoverBorderWidth: 3
                        }
                    }
                }
            };

            // Adjust configuration based on chart type
            if (type === 'bar') {
                baseConfig.type = 'bar';
                baseConfig.data.datasets[0].backgroundColor = 'rgba(102, 126, 234, 0.8)';
                baseConfig.data.datasets[0].borderColor = '#667eea';
                baseConfig.data.datasets[0].borderWidth = 1;
                baseConfig.data.datasets[0].fill = false;
                baseConfig.data.datasets[0].tension = 0;
                baseConfig.data.datasets[0].pointRadius = 0;
                baseConfig.data.datasets[0].pointHoverRadius = 0;
            } else if (type === 'area') {
                baseConfig.type = 'line';
                baseConfig.data.datasets[0].fill = true;
                baseConfig.data.datasets[0].backgroundColor = 'rgba(102, 126, 234, 0.3)';
                baseConfig.data.datasets[0].borderColor = '#667eea';
                baseConfig.data.datasets[0].borderWidth = 2;
                baseConfig.data.datasets[0].tension = 0.4;
            } else {
                baseConfig.type = 'line';
                baseConfig.data.datasets[0].fill = false;
                baseConfig.data.datasets[0].backgroundColor = 'rgba(102, 126, 234, 0.1)';
                baseConfig.data.datasets[0].borderColor = '#667eea';
                baseConfig.data.datasets[0].borderWidth = 3;
                baseConfig.data.datasets[0].tension = 0.4;
            }

            window.memberGrowthChartInstance = new Chart(canvas, baseConfig);
        }, 100);
    }

    // Events Reports
    async function loadEventsReport() {
        try {
            const dateFrom = document.getElementById('eventsDateFrom')?.value || '';
            const dateTo = document.getElementById('eventsDateTo')?.value || '';
            
            let url = 'api/reports.php?type=events';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.success) {
                displayEventsReport(data.data);
            } else {
                console.error('Error loading events report:', data.error);
            }
        } catch (error) {
            console.error('Error loading events report:', error);
        }
    }

    function displayEventsReport(data) {
        // Update event statistics
        document.getElementById('totalEvents').textContent = data.total;
        document.getElementById('regularEvents').textContent = data.regular;
        document.getElementById('specialEvents').textContent = data.special;
        document.getElementById('ministryEvents').textContent = data.ministry;
        document.getElementById('communityEvents').textContent = data.community;

        // Create event status chart
        createEventStatusChart(data.status_distribution);
    }

    function createEventStatusChart(statusData) {
        const canvas = document.getElementById('eventStatusChart');
        if (!canvas) return;

        // Destroy existing chart if it exists
        if (window.eventStatusChartInstance) {
            window.eventStatusChartInstance.destroy();
        }

        if (!statusData || statusData.length === 0) {
            canvas.style.display = 'none';
            const noDataDiv = document.createElement('div');
            noDataDiv.className = 'no-data-message';
            noDataDiv.innerHTML = '<i class="fas fa-chart-pie"></i><p>No event data available</p>';
            canvas.parentNode.appendChild(noDataDiv);
            return;
        }

        // Professional color scheme
        const colors = {
            'planned': '#667eea',
            'confirmed': '#764ba2', 
            'completed': '#4facfe',
            'cancelled': '#f5576c',
            'active': '#2ecc71',
            'inactive': '#95a5a6'
        };

        // Calculate total for percentages
        const total = statusData.reduce((sum, item) => sum + item.count, 0);

        // Prepare data for Chart.js
        const labels = statusData.map(item => {
            const status = item.status.charAt(0).toUpperCase() + item.status.slice(1);
            const percentage = ((item.count / total) * 100).toFixed(1);
            return `${status} (${item.count})`;
        });
        
        const data = statusData.map(item => item.count);
        const backgroundColor = statusData.map(item => colors[item.status] || '#95a5a6');
        const borderColor = backgroundColor.map(color => color);
        const hoverBackgroundColor = backgroundColor.map(color => color + '80');

        // Create professional chart
        window.eventStatusChartInstance = new Chart(canvas, {
            type: window.eventChartType || 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColor,
                    borderColor: borderColor,
                    borderWidth: 2,
                    hoverBackgroundColor: hoverBackgroundColor,
                    hoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: window.eventChartType === 'pie' ? 0 : '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 20,
                            font: {
                                size: 12,
                                weight: '500'
                            },
                            color: '#333',
                            generateLabels: function(chart) {
                                const data = chart.data;
                                if (data.labels.length && data.datasets.length) {
                                    return data.labels.map((label, i) => {
                                        const meta = chart.getDatasetMeta(0);
                                        const style = meta.controller.getStyle(i);
                                        const value = data.datasets[0].data[i];
                                        const percentage = ((value / total) * 100).toFixed(1);
                                        
                                        return {
                                            text: `${label} (${percentage}%)`,
                                            fillStyle: style.backgroundColor,
                                            strokeStyle: style.borderColor,
                                            lineWidth: style.borderWidth,
                                            pointStyle: 'circle',
                                            hidden: isNaN(value) || meta.data[i].hidden,
                                            index: i
                                        };
                                    });
                                }
                                return [];
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#667eea',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: true,
                        titleFont: {
                            size: 14,
                            weight: 'bold'
                        },
                        bodyFont: {
                            size: 13
                        },
                        callbacks: {
                            title: function(context) {
                                return context[0].label.split(' (')[0];
                            },
                            label: function(context) {
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.parsed} events (${percentage}%)`;
                            }
                        }
                    }
                },
                animation: {
                    animateRotate: true,
                    animateScale: true,
                    duration: 1200,
                    easing: 'easeOutQuart'
                },
                elements: {
                    arc: {
                        borderWidth: 2
                    }
                }
            }
        });

        // Create summary
        createEventStatusSummary(statusData, total);
    }

    function createEventStatusSummary(statusData, total) {
        const summaryDiv = document.getElementById('eventStatusSummary');
        if (!summaryDiv) return;

        const colors = {
            'planned': '#667eea',
            'confirmed': '#764ba2', 
            'completed': '#4facfe',
            'cancelled': '#f5576c',
            'active': '#2ecc71',
            'inactive': '#95a5a6'
        };

        let summaryHTML = '<div class="status-summary">';
        summaryHTML += '<h5>Event Status Breakdown</h5>';
        summaryHTML += '<div class="status-items">';

        statusData.forEach(item => {
            const percentage = ((item.count / total) * 100).toFixed(1);
            const status = item.status.charAt(0).toUpperCase() + item.status.slice(1);
            summaryHTML += `
                <div class="status-item">
                    <div class="status-indicator" style="background-color: ${colors[item.status] || '#95a5a6'}"></div>
                    <div class="status-info">
                        <span class="status-name">${status}</span>
                        <span class="status-count">${item.count} events</span>
                    </div>
                    <div class="status-percentage">${percentage}%</div>
                </div>
            `;
        });

        summaryHTML += '</div>';
        summaryHTML += `<div class="total-events">Total Events: <strong>${total}</strong></div>`;
        summaryHTML += '</div>';

        summaryDiv.innerHTML = summaryHTML;
    }

    function toggleEventChartType(type) {
        window.eventChartType = type;
        
        // Get current data and recreate chart
        const canvas = document.getElementById('eventStatusChart');
        if (canvas && window.eventStatusChartInstance) {
            const currentData = window.eventStatusChartInstance.data;
            const currentLabels = currentData.labels;
            const currentDataset = currentData.datasets[0];
            
            // Recreate chart with new type
            createEventStatusChart(
                currentLabels.map((label, index) => ({
                    status: label.split(' (')[0].toLowerCase(),
                    count: currentDataset.data[index]
                }))
            );
        }
    }

    function updateEventsReports() {
        loadEventsReport();
    }

    function clearEventsFilters() {
        document.getElementById('eventsDateFrom').value = '';
        document.getElementById('eventsDateTo').value = '';
        loadEventsReport();
    }

    // Attendance Reports
    async function loadAttendanceReport() {
        try {
            console.log('=== LOADING ATTENDANCE REPORT ===');
            
            // Ensure attendance reports section is visible
            const attendanceReportsSection = document.getElementById('attendance-reports');
            if (attendanceReportsSection) {
                attendanceReportsSection.style.display = 'block';
                console.log('Attendance reports section made visible');
            } else {
                console.error('attendance-reports section not found');
            }
            
            const dateFrom = document.getElementById('attendanceDateFrom')?.value || '';
            const dateTo = document.getElementById('attendanceDateTo')?.value || '';
            
            let url = 'api/reports.php?type=attendance';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            console.log('Fetching URL:', url);
            const response = await fetch(url);
            const data = await response.json();

            console.log('API Response:', data);

            if (data.success) {
                // Small delay to ensure DOM elements are available
                setTimeout(() => {
                    displayAttendanceReport(data.data);
                }, 100);
            } else {
                console.error('Error loading attendance report:', data.error);
            }
        } catch (error) {
            console.error('Error loading attendance report:', error);
        }
    }

    function displayAttendanceReport(data) {
        console.log('displayAttendanceReport called with data:', data);
        
        // Update attendance summary with unique IDs
        const avgAttendanceEl = document.getElementById('reportsAvgAttendance');
        const peakAttendanceEl = document.getElementById('reportsPeakAttendance');
        const totalServicesEl = document.getElementById('reportsTotalServices');
        
        if (avgAttendanceEl) {
            avgAttendanceEl.textContent = Math.round(data.avg_attendance || 0);
            console.log('Updated reportsAvgAttendance:', data.avg_attendance);
        } else {
            console.error('reportsAvgAttendance element not found');
        }
        
        if (peakAttendanceEl) {
            peakAttendanceEl.textContent = data.peak_attendance || 0;
            console.log('Updated reportsPeakAttendance:', data.peak_attendance);
        } else {
            console.error('reportsPeakAttendance element not found');
        }
        
        if (totalServicesEl) {
            totalServicesEl.textContent = data.total_services || 0;
            console.log('Updated reportsTotalServices:', data.total_services);
        } else {
            console.error('reportsTotalServices element not found');
        }

        // Create attendance trend chart
        createAttendanceTrendChart(data.trends);
        
        console.log('=== ATTENDANCE REPORT DISPLAYED ===');
    }

    function createAttendanceTrendChart(trends) {
        const canvas = document.getElementById('attendanceTrendChart');
        if (!canvas) return;

        // Destroy existing chart if it exists
        if (window.attendanceTrendChartInstance) {
            window.attendanceTrendChartInstance.destroy();
            window.attendanceTrendChartInstance = null;
        }

        if (!trends || trends.length === 0) {
            canvas.style.display = 'none';
            const noDataDiv = document.createElement('div');
            noDataDiv.className = 'no-data-message';
            noDataDiv.innerHTML = '<i class="fas fa-chart-line"></i><p>No attendance data available</p>';
            canvas.parentNode.appendChild(noDataDiv);
            return;
        }

        // Prepare data for Chart.js
        const labels = trends.map(t => {
            // Format month labels (e.g., "2024-01" -> "Jan 2024")
            const date = new Date(t.month + '-01');
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        
        const attendanceData = trends.map(t => t.attendance);
        const maxAttendance = Math.max(...attendanceData);
        const minAttendance = Math.min(...attendanceData);
        const avgAttendance = attendanceData.reduce((a, b) => a + b, 0) / attendanceData.length;

        // Determine chart type and fill setting
        const chartType = window.attendanceChartType || 'line';
        const isFilled = chartType === 'filled';
        const actualChartType = isFilled ? 'line' : chartType;

        // Create professional chart
        window.attendanceTrendChartInstance = new Chart(canvas, {
            type: actualChartType,
            data: {
                labels: labels,
                datasets: [{
                    label: 'Attendance',
                    data: attendanceData,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointHoverBackgroundColor: '#667eea',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 3,
                    fill: isFilled,
                    tension: (actualChartType === 'line' || isFilled) ? 0.4 : 0,
                    spanGaps: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#667eea',
                        borderWidth: 1,
                        cornerRadius: 8,
                        titleFont: {
                            size: 14,
                            weight: 'bold'
                        },
                        bodyFont: {
                            size: 13
                        },
                        callbacks: {
                            title: function(context) {
                                return context[0].label;
                            },
                            label: function(context) {
                                return `${context.parsed.y} attendees`;
                            },
                            afterLabel: function(context) {
                                const value = context.parsed.y;
                                const percentage = ((value - minAttendance) / (maxAttendance - minAttendance) * 100).toFixed(1);
                                return `Performance: ${percentage}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            display: true,
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#666',
                            font: {
                                size: 11,
                                weight: '500'
                            },
                            maxRotation: 45,
                            minRotation: 0
                        }
                    },
                    y: {
                        display: true,
                        grid: {
                            display: true,
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#666',
                            font: {
                                size: 11,
                                weight: '500'
                            },
                            callback: function(value) {
                                return value + ' people';
                            }
                        },
                        min: Math.max(0, minAttendance - 10),
                        max: maxAttendance + 10
                    }
                },
                animation: {
                    duration: 1500,
                    easing: 'easeInOutQuart',
                    delay: (context) => {
                        return context.type === 'data' && context.mode === 'default' ? context.dataIndex * 100 : 0;
                    }
                },
                elements: {
                    point: {
                        hoverBackgroundColor: '#667eea'
                    }
                }
            }
        });

        // Create attendance summary
        createAttendanceSummary(trends, maxAttendance, minAttendance, avgAttendance);
    }

    function createAttendanceSummary(trends, maxAttendance, minAttendance, avgAttendance) {
        const summaryDiv = document.getElementById('attendanceSummary');
        if (!summaryDiv) return;

        const latestTrend = trends[trends.length - 1];
        const previousTrend = trends[trends.length - 2];
        const growth = previousTrend ? ((latestTrend.attendance - previousTrend.attendance) / previousTrend.attendance * 100) : 0;

        let summaryHTML = '<div class="attendance-summary">';
        summaryHTML += '<h5>Attendance Overview</h5>';
        summaryHTML += '<div class="attendance-stats">';
        
        summaryHTML += `
            <div class="stat-item">
                <div class="stat-icon">
                    <i class="fas fa-users"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-label">Current Month</span>
                    <span class="stat-value">${latestTrend.attendance} people</span>
                </div>
            </div>
        `;
        
        summaryHTML += `
            <div class="stat-item">
                <div class="stat-icon">
                    <i class="fas fa-chart-line"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-label">Average</span>
                    <span class="stat-value">${Math.round(avgAttendance)} people</span>
                </div>
            </div>
        `;
        
        summaryHTML += `
            <div class="stat-item">
                <div class="stat-icon">
                    <i class="fas fa-trophy"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-label">Peak Attendance</span>
                    <span class="stat-value">${maxAttendance} people</span>
                </div>
            </div>
        `;
        
        summaryHTML += `
            <div class="stat-item">
                <div class="stat-icon">
                    <i class="fas fa-arrow-${growth >= 0 ? 'up' : 'down'}"></i>
                </div>
                <div class="stat-info">
                    <span class="stat-label">Growth</span>
                    <span class="stat-value ${growth >= 0 ? 'positive' : 'negative'}">${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%</span>
                </div>
            </div>
        `;

        summaryHTML += '</div>';
        summaryHTML += '</div>';

        summaryDiv.innerHTML = summaryHTML;
    }

    function updateAttendanceReports() {
        loadAttendanceReport();
    }

    function toggleAttendanceChartType(type) {
        window.attendanceChartType = type;
        
        // Get current data and recreate chart
        const canvas = document.getElementById('attendanceTrendChart');
        if (canvas && window.attendanceTrendChartInstance) {
            const currentData = window.attendanceTrendChartInstance.data;
            const currentLabels = currentData.labels;
            const currentDataset = currentData.datasets[0];
            
            // Convert labels back to month format
            const trends = currentLabels.map((label, index) => {
                const date = new Date(label);
                const month = date.toISOString().slice(0, 7); // YYYY-MM format
                return {
                    month: month,
                    attendance: currentDataset.data[index]
                };
            });
            
            // Small delay to ensure chart is properly destroyed
            setTimeout(() => {
                createAttendanceTrendChart(trends);
            }, 100);
        }
    }

    function clearAttendanceFilters() {
        document.getElementById('attendanceDateFrom').value = '';
        document.getElementById('attendanceDateTo').value = '';
        loadAttendanceReport();
    }

    // ==================== ATTENDANCE MANAGEMENT ====================
    
    let attendanceData = [];
    let selectedAttendanceIds = new Set();


function showAttendanceLoading(show) {
    const loadingElement = document.getElementById('attendanceLoading');
    const tableView = document.getElementById('tableView');
    const cardView = document.getElementById('cardView');
    
    if (loadingElement) {
        loadingElement.style.display = show ? 'flex' : 'none';
    }
    if (tableView) {
        tableView.style.display = show ? 'none' : 'block';
    }
    if (cardView) {
        cardView.style.display = show ? 'none' : 'block';
    }
}
function updateAttendanceSummary(data) {
    console.log('updateAttendanceSummary called with data:', data);
    
    const totalServices = data.length;
    const totalAttendance = data.reduce((sum, record) => sum + (record.total_attendance || 0), 0);
    const totalVisitors = data.reduce((sum, record) => sum + (record.first_time_visitors || 0), 0);
    const avgAttendance = totalServices > 0 ? Math.round(totalAttendance / totalServices) : 0;
    
    console.log('Calculated summary:', {
        totalServices,
        totalAttendance,
        totalVisitors,
        avgAttendance
    });
    
    // Update summary cards with unique IDs
    const totalServicesEl = document.getElementById('attendanceTotalServices');
    const totalAttendanceEl = document.getElementById('attendanceTotalAttendance');
    const totalVisitorsEl = document.getElementById('attendanceTotalVisitors');
    const avgAttendanceEl = document.getElementById('attendanceAvgAttendance');
    
    console.log('Summary elements found:', {
        totalServices: !!totalServicesEl,
        totalAttendance: !!totalAttendanceEl,
        totalVisitors: !!totalVisitorsEl,
        avgAttendance: !!avgAttendanceEl
    });
    
    if (totalServicesEl) {
        totalServicesEl.textContent = totalServices;
        console.log('Updated attendanceTotalServices:', totalServices);
    } else {
        console.error('attendanceTotalServices element not found');
    }
    
    if (totalAttendanceEl) {
        totalAttendanceEl.textContent = totalAttendance.toLocaleString();
        console.log('Updated attendanceTotalAttendance:', totalAttendance);
    } else {
        console.error('attendanceTotalAttendance element not found');
    }
    
    if (totalVisitorsEl) {
        totalVisitorsEl.textContent = totalVisitors.toLocaleString();
        console.log('Updated attendanceTotalVisitors:', totalVisitors);
    } else {
        console.error('attendanceTotalVisitors element not found');
    }
    
    if (avgAttendanceEl) {
        avgAttendanceEl.textContent = avgAttendance.toLocaleString();
        console.log('Updated attendanceAvgAttendance:', avgAttendance);
    } else {
        console.error('attendanceAvgAttendance element not found');
    }
    
    // Update record count
    const recordCountEl = document.getElementById('attendanceRecordCount');
    if (recordCountEl) {
        recordCountEl.textContent = `${totalServices} record${totalServices !== 1 ? 's' : ''}`;
        console.log('Updated attendanceRecordCount:', recordCountEl.textContent);
    }
    
    console.log('=== ATTENDANCE SUMMARY UPDATED ===');
}

function displayAttendanceData(data) {
    displayAttendanceTable(data);
    displayAttendanceCards(data);
}

function displayAttendanceTable(data) {
    const tableBody = document.getElementById('attendanceTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="10" class="no-data">
                    <i class="fas fa-inbox"></i>
                    <p>No attendance records found</p>
                </td>
            </tr>
        `;
        return;
    }

    data.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <input type="checkbox" class="attendance-checkbox" value="${record.id}" onchange="updateAttendanceSelection()">
            </td>
            <td>
                <div class="service-info">
                    <strong>${record.service_name || 'Unknown Service'}</strong>
                </div>
            </td>
            <td>
                <div class="date-info">
                    <i class="fas fa-calendar-alt"></i>
                    ${formatDate(record.service_date)}
                </div>
            </td>
            <td>
                <div class="attendance-number">
                    <strong>${record.total_attendance}</strong>
                </div>
            </td>
            <td>
                <div class="visitor-count">
                    <i class="fas fa-user-plus"></i>
                    ${record.first_time_visitors || 0}
                </div>
            </td>
            <td>
                <div class="demographic-count">
                    <i class="fas fa-child"></i>
                    ${record.children_count || 0}
                </div>
            </td>
            <td>
                <div class="demographic-count">
                    <i class="fas fa-user"></i>
                    ${record.adults_count || 0}
                </div>
            </td>
            <td>
                <div class="demographic-count">
                    <i class="fas fa-user-friends"></i>
                    ${record.seniors_count || 0}
                </div>
            </td>
            <td>
                <div class="notes-info">
                    ${record.notes ? `<i class="fas fa-sticky-note"></i> ${record.notes}` : '-'}
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon" onclick="viewAttendance(${record.id})" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editAttendance(${record.id})" title="Edit Record">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon btn-danger" onclick="confirmDeleteAttendance(${record.id})" title="Delete Record">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function displayAttendanceCards(data) {
    const cardsContainer = document.getElementById('attendanceCards');
    if (!cardsContainer) return;

    cardsContainer.innerHTML = '';

    if (data.length === 0) {
        cardsContainer.innerHTML = `
            <div class="no-data-card">
                <i class="fas fa-inbox"></i>
                <h3>No attendance records found</h3>
                <p>Start by adding your first attendance record</p>
            </div>
        `;
        return;
    }

    data.forEach(record => {
        const card = document.createElement('div');
        card.className = 'attendance-card';
        card.innerHTML = `
            <div class="card-header">
                <h3 class="card-title">${record.service_name || 'Unknown Service'}</h3>
                <span class="card-date">${formatDate(record.service_date)}</span>
            </div>
            <div class="card-stats">
                <div class="stat-item">
                    <div class="stat-value">${record.total_attendance}</div>
                    <div class="stat-label">Total Attendance</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${record.first_time_visitors || 0}</div>
                    <div class="stat-label">Visitors</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${record.children_count || 0}</div>
                    <div class="stat-label">Children</div>
                </div>
                <div class="stat-item">
                    <div class="stat-value">${record.adults_count || 0}</div>
                    <div class="stat-label">Adults</div>
                </div>
            </div>
            ${record.notes ? `
                <div class="card-notes">
                    <i class="fas fa-sticky-note"></i>
                    ${record.notes}
                </div>
            ` : ''}
            <div class="card-actions">
                <button class="btn-icon" onclick="viewAttendance(${record.id})" title="View Details">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-icon" onclick="editAttendance(${record.id})" title="Edit Record">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-danger" onclick="confirmDeleteAttendance(${record.id})" title="Delete Record">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        cardsContainer.appendChild(card);
    });
}

function toggleTableView(view) {
    const tableView = document.getElementById('tableView');
    const cardView = document.getElementById('cardView');
    const tableBtn = document.querySelector('.view-options .btn-icon[onclick*="table"]');
    const cardBtn = document.querySelector('.view-options .btn-icon[onclick*="cards"]');
    
    if (view === 'table') {
        if (tableView) tableView.style.display = 'block';
        if (cardView) cardView.style.display = 'none';
        if (tableBtn) tableBtn.classList.add('active');
        if (cardBtn) cardBtn.classList.remove('active');
    } else {
        if (tableView) tableView.style.display = 'none';
        if (cardView) cardView.style.display = 'block';
        if (tableBtn) tableBtn.classList.remove('active');
        if (cardBtn) cardBtn.classList.add('active');
    }
}

    let availableServices = [];
    let serviceSuggestionsTimeout;

    async function loadServiceOptions() {
        try {
            const response = await fetch('api/events.php?type=regular');
            const data = await response.json();
            
            if (data.success) {
                availableServices = data.data;
                
                // Populate filter dropdown
                const serviceFilter = document.getElementById('attendanceServiceFilter');
                if (serviceFilter) {
                    serviceFilter.innerHTML = '<option value="">All Services</option>';
                    data.data.forEach(event => {
                        const option = document.createElement('option');
                        option.value = event.id;
                        option.textContent = event.name;
                        serviceFilter.appendChild(option);
                    });
                }
                
                // Setup autocomplete for service input
                setupServiceAutocomplete();
            }
        } catch (error) {
            console.error('Error loading service options:', error);
        }
    }

    function setupServiceAutocomplete() {
        const serviceInput = document.getElementById('attendanceService');
        const suggestionsContainer = document.getElementById('serviceSuggestions');
        
        if (!serviceInput || !suggestionsContainer) return;
        
        serviceInput.addEventListener('input', function() {
            const query = this.value.toLowerCase().trim();
            
            // Clear previous timeout
            if (serviceSuggestionsTimeout) {
                clearTimeout(serviceSuggestionsTimeout);
            }
            
            if (query.length < 2) {
                suggestionsContainer.style.display = 'none';
                return;
            }
            
            // Debounce the search
            serviceSuggestionsTimeout = setTimeout(() => {
                showServiceSuggestions(query, suggestionsContainer);
            }, 300);
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', function(e) {
            if (!serviceInput.contains(e.target) && !suggestionsContainer.contains(e.target)) {
                suggestionsContainer.style.display = 'none';
            }
        });
        
        // Handle keyboard navigation
        serviceInput.addEventListener('keydown', function(e) {
            const suggestions = suggestionsContainer.querySelectorAll('.suggestion-item');
            const activeSuggestion = suggestionsContainer.querySelector('.suggestion-item.active');
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (activeSuggestion) {
                    activeSuggestion.classList.remove('active');
                    const next = activeSuggestion.nextElementSibling;
                    if (next) {
                        next.classList.add('active');
                    } else if (suggestions.length > 0) {
                        suggestions[0].classList.add('active');
                    }
                } else if (suggestions.length > 0) {
                    suggestions[0].classList.add('active');
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (activeSuggestion) {
                    activeSuggestion.classList.remove('active');
                    const prev = activeSuggestion.previousElementSibling;
                    if (prev) {
                        prev.classList.add('active');
                    } else if (suggestions.length > 0) {
                        suggestions[suggestions.length - 1].classList.add('active');
                    }
                }
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestion) {
                    selectService(activeSuggestion);
                }
            } else if (e.key === 'Escape') {
                suggestionsContainer.style.display = 'none';
            }
        });
    }

    function showServiceSuggestions(query, container) {
        const filteredServices = availableServices.filter(service => 
            service.name.toLowerCase().includes(query)
        );
        
        container.innerHTML = '';
        
        if (filteredServices.length === 0) {
            container.innerHTML = '<div class="suggestion-item no-results">No services found</div>';
        } else {
            filteredServices.forEach(service => {
                const suggestionItem = document.createElement('div');
                suggestionItem.className = 'suggestion-item';
                suggestionItem.innerHTML = `
                    <div class="service-name">${service.name}</div>
                    <div class="service-type">${service.type || 'Regular Service'}</div>
                `;
                
                suggestionItem.addEventListener('click', () => selectService(suggestionItem, service));
                suggestionItem.addEventListener('mouseenter', () => {
                    container.querySelectorAll('.suggestion-item').forEach(item => item.classList.remove('active'));
                    suggestionItem.classList.add('active');
                });
                
                container.appendChild(suggestionItem);
            });
        }
        
        container.style.display = 'block';
    }

    function selectService(suggestionElement, service = null) {
        const serviceInput = document.getElementById('attendanceService');
        const suggestionsContainer = document.getElementById('serviceSuggestions');
        
        if (service) {
            serviceInput.value = service.name;
            serviceInput.setAttribute('data-service-id', service.id);
        } else {
            const serviceName = suggestionElement.querySelector('.service-name').textContent;
            serviceInput.value = serviceName;
            
            // Find the service ID
            const matchedService = availableServices.find(s => s.name === serviceName);
            if (matchedService) {
                serviceInput.setAttribute('data-service-id', matchedService.id);
            }
        }
        
        suggestionsContainer.style.display = 'none';
        serviceInput.focus();
    }

    function showAddAttendanceModal() {
        document.getElementById('attendanceModalTitle').textContent = 'Add Attendance Record';
        document.getElementById('attendanceForm').reset();
        document.getElementById('attendanceId').value = '';
        document.getElementById('attendanceDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('attendanceModal').style.display = 'block';
    }

    function editAttendance(id) {
        const record = attendanceData.find(r => r.id == id);
        if (!record) return;

        document.getElementById('attendanceModalTitle').textContent = 'Edit Attendance Record';
        document.getElementById('attendanceId').value = record.id;
        document.getElementById('attendanceService').value = record.service_id;
        document.getElementById('attendanceDate').value = record.service_date;
        document.getElementById('attendanceTotal').value = record.total_attendance;
        document.getElementById('attendanceVisitors').value = record.first_time_visitors || 0;
        document.getElementById('attendanceChildren').value = record.children_count || 0;
        document.getElementById('attendanceAdults').value = record.adults_count || 0;
        document.getElementById('attendanceSeniors').value = record.seniors_count || 0;
        document.getElementById('attendanceNotes').value = record.notes || '';
        
        document.getElementById('attendanceModal').style.display = 'block';
    }

    function viewAttendance(id) {
        const record = attendanceData.find(r => r.id == id);
        if (!record) return;

        document.getElementById('viewAttendanceService').textContent = record.service_name || 'Unknown Service';
        document.getElementById('viewAttendanceDate').textContent = formatDate(record.service_date);
        document.getElementById('viewAttendanceTotal').textContent = record.total_attendance;
        document.getElementById('viewAttendanceVisitors').textContent = record.first_time_visitors || 0;
        document.getElementById('viewAttendanceChildren').textContent = record.children_count || 0;
        document.getElementById('viewAttendanceAdults').textContent = record.adults_count || 0;
        document.getElementById('viewAttendanceSeniors').textContent = record.seniors_count || 0;
        document.getElementById('viewAttendanceNotes').textContent = record.notes || 'No notes';
        
        document.getElementById('viewAttendanceModal').style.display = 'block';
    }

    async function saveAttendance() {
        console.log('=== SAVE ATTENDANCE CALLED ===');
        const form = document.getElementById('attendanceForm');
        const formData = new FormData(form);
        
        const serviceInput = document.getElementById('attendanceService');
        const serviceId = serviceInput.getAttribute('data-service-id');
        const serviceName = serviceInput.value.trim();
        
        console.log('Service input found:', !!serviceInput);
        console.log('Service name:', serviceName);
        
        const data = {
            service_id: serviceId || null,
            service_name: serviceName,
            service_date: document.getElementById('attendanceDate').value,
            total_attendance: parseInt(document.getElementById('attendanceTotal').value) || 0,
            first_time_visitors: parseInt(document.getElementById('attendanceVisitors').value) || 0,
            children_count: parseInt(document.getElementById('attendanceChildren').value) || 0,
            adults_count: parseInt(document.getElementById('attendanceAdults').value) || 0,
            seniors_count: parseInt(document.getElementById('attendanceSeniors').value) || 0,
            notes: document.getElementById('attendanceNotes').value
        };

        console.log('Form data:', data);
        
        if (!data.service_name || !data.service_date || data.total_attendance < 0) {
            console.log('Validation failed:', {service_name: data.service_name, service_date: data.service_date, total_attendance: data.total_attendance});
            showNotification('Please fill in all required fields', 'error');
            return;
        }

        try {
            // Check if we're editing an existing record
            const modal = document.getElementById('attendanceModal');
            const editId = modal.getAttribute('data-edit-id');
            const attendanceId = document.getElementById('attendanceId')?.value || editId;
            const url = attendanceId ? `api/attendance.php?action=update&id=${attendanceId}` : 'api/attendance.php?action=add';
            const method = attendanceId ? 'PUT' : 'POST';
            
            console.log('Making API call:', {url, method, data});

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            console.log('API response:', result);
            
            if (result.success) {
                console.log('Attendance saved successfully');
                showNotification(attendanceId ? 'Attendance updated successfully' : 'Attendance added successfully', 'success');
                closeAttendanceModal();
                loadAttendanceData();
                
                // Clear edit state after successful save
                const modal = document.getElementById('attendanceModal');
                modal.removeAttribute('data-edit-id');
            } else {
                console.log('API error:', result.error);
                showNotification(result.error || 'Error saving attendance', 'error');
            }
        } catch (error) {
            console.error('Error saving attendance:', error);
            showNotification('Error saving attendance', 'error');
        }
    }

    function confirmDeleteAttendance(id) {
        const record = attendanceData.find(r => r.id == id);
        const serviceName = record ? record.service_name : 'this record';
        const date = record ? formatDate(record.service_date) : '';
        
        if (confirm(`Are you sure you want to delete the attendance record for "${serviceName}" on ${date}?\n\nThis action cannot be undone.`)) {
            deleteAttendance(id);
        }
    }

    async function deleteAttendance(id) {
        try {
            const response = await fetch(`api/attendance.php?action=delete&id=${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (result.success) {
                showNotification('Attendance record deleted successfully', 'success');
                loadAttendanceData();
            } else {
                showNotification(result.error || 'Error deleting attendance', 'error');
            }
        } catch (error) {
            console.error('Error deleting attendance:', error);
            showNotification('Error deleting attendance', 'error');
        }
    }

    function closeAttendanceModal() {
        console.log('Closing attendance modal...');
        document.getElementById('attendanceModal').style.display = 'none';
    }

    function showNotification(message, type = 'info') {
        console.log(`${type.toUpperCase()}: ${message}`);
        alert(message); // Simple alert for now
    }

    function closeViewAttendanceModal() {
        document.getElementById('viewAttendanceModal').style.display = 'none';
    }

    function editAttendanceFromView() {
        closeViewAttendanceModal();
        const attendanceId = document.getElementById('attendanceId').value;
        if (attendanceId) {
            editAttendance(attendanceId);
        }
    }

    function filterAttendanceData() {
        const searchTerm = document.getElementById('attendanceSearchInput').value.toLowerCase();
        const serviceFilter = document.getElementById('attendanceServiceFilter').value;
        const dateFrom = document.getElementById('attendanceDateFrom').value;
        const dateTo = document.getElementById('attendanceDateTo').value;

        console.log('Filtering attendance data:', {
            searchTerm,
            serviceFilter,
            dateFrom,
            dateTo,
            totalRecords: attendanceData.length
        });

        let filteredData = attendanceData.filter(record => {
            const matchesSearch = !searchTerm || 
                (record.service_name && record.service_name.toLowerCase().includes(searchTerm)) ||
                (record.notes && record.notes.toLowerCase().includes(searchTerm));
            
            const matchesService = !serviceFilter || record.service_id == serviceFilter;
            
            const matchesDateFrom = !dateFrom || record.service_date >= dateFrom;
            const matchesDateTo = !dateTo || record.service_date <= dateTo;
            
            return matchesSearch && matchesService && matchesDateFrom && matchesDateTo;
        });

        console.log('Filtered results:', filteredData.length, 'records');
        displayAttendanceData(filteredData);
    }

    function clearAttendanceFilters() {
        document.getElementById('attendanceSearchInput').value = '';
        document.getElementById('attendanceServiceFilter').value = '';
        document.getElementById('attendanceDateFrom').value = '';
        document.getElementById('attendanceDateTo').value = '';
        displayAttendanceData(attendanceData);
    }

    function clearAttendanceReportFilters() {
        document.getElementById('attendanceDateFrom').value = '';
        document.getElementById('attendanceDateTo').value = '';
        loadAttendanceReport();
    }


    // Test function for debugging navigation
    window.testReportsNavigation = function() {
        console.log('=== TESTING REPORTS NAVIGATION ===');
        console.log('Current active section:', document.querySelector('.content-section.active')?.id);
        console.log('Reports section exists:', !!document.getElementById('reports'));
        console.log('Reports categories visible:', document.querySelector('.reports-categories')?.style.display);
        console.log('Attendance reports visible:', document.getElementById('attendance-reports')?.style.display);
        
        // Test showReportsMain
        console.log('Testing showReportsMain...');
        showReportsMain();
        
        setTimeout(() => {
            console.log('After showReportsMain - Active section:', document.querySelector('.content-section.active')?.id);
            console.log('After showReportsMain - Reports categories visible:', document.querySelector('.reports-categories')?.style.display);
        }, 100);
    };


    // Test function for debugging search
    window.testAttendanceSearch = function() {
        console.log('=== TESTING ATTENDANCE SEARCH ===');
        console.log('Attendance data:', attendanceData);
        console.log('Search input element:', document.getElementById('attendanceSearchInput'));
        console.log('Filter function exists:', typeof filterAttendanceData);
        
        // Test with sample search
        if (attendanceData.length > 0) {
            console.log('Testing search with first service name...');
            const firstService = attendanceData[0].service_name;
            if (firstService) {
                document.getElementById('attendanceSearchInput').value = firstService.substring(0, 3);
                filterAttendanceData();
            }
        } else {
            console.log('No attendance data loaded yet');
        }
    };


    // ==================== ANNOUNCEMENT MANAGEMENT ====================
    
    let announcementData = [];
    let selectedAnnouncementIds = new Set();
    let currentAnnouncementView = 'grid';

    async function loadAnnouncementData() {
        console.log('=== LOADING ANNOUNCEMENT DATA ===');
        try {
            // Show loading state
            showAnnouncementLoading(true);
            
            const response = await fetch('api/announcements.php?action=list');
            console.log('Announcement API response status:', response.status);
            
            const data = await response.json();
            console.log('Announcement API response data:', data);
            
            if (data.success) {
                announcementData = data.data;
                console.log('Announcement data loaded:', announcementData);
                console.log('Number of records:', announcementData.length);
                
                displayAnnouncementData(announcementData);
                updateAnnouncementSummary(announcementData);
                
                // Ensure the correct view is shown
                toggleAnnouncementView(currentAnnouncementView);
            } else {
                console.error('Error loading announcement data:', data.error);
                showNotification('Error loading announcement data', 'error');
            }
        } catch (error) {
            console.error('Error loading announcement data:', error);
            showNotification('Error loading announcement data', 'error');
        } finally {
            // Hide loading state
            showAnnouncementLoading(false);
            console.log('=== ANNOUNCEMENT DATA LOADING COMPLETE ===');
        }
    }

    function showAnnouncementLoading(show) {
        const loadingElement = document.getElementById('announcementLoading');
        const gridView = document.getElementById('announcementsGrid');
        const listView = document.getElementById('announcementsList');
        
        console.log('showAnnouncementLoading called with:', show);
        console.log('Elements found:', { loadingElement, gridView, listView });
        
        if (loadingElement) {
            loadingElement.style.display = show ? 'flex' : 'none';
            console.log('Loading element display set to:', loadingElement.style.display);
        }
        
        if (gridView) {
            if (show) {
                gridView.style.display = 'none';
            } else {
                // Only show grid if we're in grid view
                if (currentAnnouncementView === 'grid') {
                    gridView.style.display = 'block';
                }
            }
            console.log('Grid view display set to:', gridView.style.display);
        }
        
        if (listView) {
            if (show) {
                listView.style.display = 'none';
            } else {
                // Only show list if we're in list view
                if (currentAnnouncementView === 'list') {
                    listView.style.display = 'block';
                }
            }
            console.log('List view display set to:', listView.style.display);
        }
    }
    function updateAnnouncementSummary(data) {
        console.log('updateAnnouncementSummary called with data:', data);
        
        const totalAnnouncements = data.length;
        
        // Debug: Check what status values we actually have
        const statusValues = [...new Set(data.map(record => record.status))];
        const priorityValues = [...new Set(data.map(record => record.priority))];
        console.log('Status values found:', statusValues);
        console.log('Priority values found:', priorityValues);
        
        // Debug: Show first few records to see structure
        console.log('First 3 records:', data.slice(0, 3).map(record => ({
            id: record.id,
            title: record.title,
            status: record.status,
            priority: record.priority,
            type: record.type
        })));
        
        const activeAnnouncements = data.filter(record => record.status === 'active').length;
        const urgentAnnouncements = data.filter(record => record.priority === 'urgent').length;
        const draftAnnouncements = data.filter(record => record.status === 'draft').length;
        
        console.log('Calculated summary:', {
            totalAnnouncements,
            activeAnnouncements,
            urgentAnnouncements,
            draftAnnouncements
        });
        
        // Update summary cards
        const totalAnnouncementsEl = document.getElementById('announcementTotalAnnouncements');
        const activeAnnouncementsEl = document.getElementById('announcementActiveAnnouncements');
        const urgentAnnouncementsEl = document.getElementById('announcementUrgentAnnouncements');
        const draftAnnouncementsEl = document.getElementById('announcementDraftAnnouncements');
        
        console.log('Summary elements found:', {
            totalAnnouncements: !!totalAnnouncementsEl,
            activeAnnouncements: !!activeAnnouncementsEl,
            urgentAnnouncements: !!urgentAnnouncementsEl,
            draftAnnouncements: !!draftAnnouncementsEl
        });
        
        if (totalAnnouncementsEl) {
            totalAnnouncementsEl.textContent = totalAnnouncements;
            console.log('Updated totalAnnouncements:', totalAnnouncements);
        } else {
            console.error('totalAnnouncements element not found');
        }
        
        if (activeAnnouncementsEl) {
            activeAnnouncementsEl.textContent = activeAnnouncements;
            console.log('Updated activeAnnouncements:', activeAnnouncements);
        } else {
            console.error('activeAnnouncements element not found');
        }
        
        if (urgentAnnouncementsEl) {
            urgentAnnouncementsEl.textContent = urgentAnnouncements;
            console.log('Updated urgentAnnouncements:', urgentAnnouncements);
        } else {
            console.error('urgentAnnouncements element not found');
        }
        
        if (draftAnnouncementsEl) {
            draftAnnouncementsEl.textContent = draftAnnouncements;
            console.log('Updated draftAnnouncements:', draftAnnouncements);
        } else {
            console.error('draftAnnouncements element not found');
        }
        
        // Update record count
        const recordCountEl = document.getElementById('announcementRecordCount');
        if (recordCountEl) {
            recordCountEl.textContent = `${totalAnnouncements} record${totalAnnouncements !== 1 ? 's' : ''}`;
            console.log('Updated announcementRecordCount:', recordCountEl.textContent);
        }
        
        console.log('=== ANNOUNCEMENT SUMMARY UPDATED ===');
    }

    function displayAnnouncementData(data) {
        if (currentAnnouncementView === 'grid') {
            displayAnnouncementGrid(data);
        } else {
            displayAnnouncementList(data);
        }
    }

    function displayAnnouncementGrid(data) {
        console.log('displayAnnouncementGrid called with data:', data);
        const grid = document.getElementById('announcementsGrid');
        if (!grid) {
            console.error('announcementsGrid element not found');
            return;
        }

        console.log('Grid element found:', grid);
        console.log('Data length:', data.length);

        if (data.length === 0) {
            grid.innerHTML = '<div class="no-data">No announcements found</div>';
            console.log('No data, showing no-data message');
            return;
        }

        grid.innerHTML = data.map(announcement => `
            <div class="announcement-card ${announcement.priority}" data-id="${announcement.id}">
                <div class="announcement-header">
                    <div>
                        <h3 class="announcement-title">${announcement.title}</h3>
                        <span class="announcement-type ${announcement.type}">${announcement.type}</span>
                    </div>
                    <div class="announcement-actions">
                        <input type="checkbox" class="announcement-checkbox" onchange="toggleAnnouncementSelection(${announcement.id})">
                        <button class="btn btn-sm btn-outline" onclick="viewAnnouncement(${announcement.id})" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="editAnnouncement(${announcement.id})" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="confirmDeleteAnnouncement(${announcement.id})" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="announcement-content">${announcement.content}</div>
                <div class="announcement-meta">
                    <div>
                        <span class="announcement-priority ${announcement.priority}">${announcement.priority}</span>
                        <span class="announcement-status ${announcement.status}">${announcement.status}</span>
                    </div>
                    <div>${formatDate(announcement.date)}</div>
                </div>
            </div>
        `).join('');
        
        console.log('Grid HTML updated, length:', grid.innerHTML.length);
        console.log('Grid display style:', grid.style.display);
        console.log('Grid visibility:', window.getComputedStyle(grid).display);
    }

    function displayAnnouncementList(data) {
        const listContent = document.getElementById('announcementListContent');
        if (!listContent) return;

        if (data.length === 0) {
            listContent.innerHTML = '<div class="no-data">No announcements found</div>';
            return;
        }

        listContent.innerHTML = data.map(announcement => `
            <div class="announcement-list-item" data-id="${announcement.id}">
                <div>
                    <div class="announcement-list-title">${announcement.title}</div>
                    <div class="announcement-list-meta">${announcement.content.substring(0, 100)}${announcement.content.length > 100 ? '...' : ''}</div>
                </div>
                <div>
                    <span class="announcement-type ${announcement.type}">${announcement.type}</span>
                </div>
                <div>
                    <span class="announcement-priority ${announcement.priority}">${announcement.priority}</span>
                </div>
                <div>
                    <span class="announcement-status ${announcement.status}">${announcement.status}</span>
                </div>
                <div>${formatDate(announcement.date)}</div>
                <div>
                    <input type="checkbox" class="announcement-checkbox" onchange="toggleAnnouncementSelection(${announcement.id})">
                    <button class="btn btn-sm btn-outline" onclick="viewAnnouncement(${announcement.id})" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-primary" onclick="editAnnouncement(${announcement.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="confirmDeleteAnnouncement(${announcement.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    function toggleAnnouncementView(view) {
        currentAnnouncementView = view;
        
        const gridBtn = document.getElementById('gridViewBtn');
        const listBtn = document.getElementById('listViewBtn');
        const gridView = document.getElementById('announcementsGrid');
        const listView = document.getElementById('announcementsList');
        
        if (view === 'grid') {
            gridBtn.classList.add('active');
            listBtn.classList.remove('active');
            gridView.style.display = 'block';
            listView.style.display = 'none';
        } else {
            listBtn.classList.add('active');
            gridBtn.classList.remove('active');
            gridView.style.display = 'none';
            listView.style.display = 'block';
        }
        
        // Redisplay data in the selected view
        displayAnnouncementData(announcementData);
    }

    function filterAnnouncementData() {
        const searchTerm = document.getElementById('announcementSearchInput').value.toLowerCase();
        const typeFilter = document.getElementById('announcementTypeFilter').value;
        const statusFilter = document.getElementById('announcementStatusFilter').value;
        const priorityFilter = document.getElementById('announcementPriorityFilter').value;
        const dateFrom = document.getElementById('announcementDateFrom').value;
        const dateTo = document.getElementById('announcementDateTo').value;

        console.log('Filtering announcement data:', {
            searchTerm,
            typeFilter,
            statusFilter,
            priorityFilter,
            dateFrom,
            dateTo,
            totalRecords: announcementData.length
        });

        let filteredData = announcementData.filter(record => {
            const matchesSearch = !searchTerm || 
                record.title.toLowerCase().includes(searchTerm) ||
                record.content.toLowerCase().includes(searchTerm);
            
            const matchesType = !typeFilter || record.type === typeFilter;
            const matchesStatus = !statusFilter || record.status === statusFilter;
            const matchesPriority = !priorityFilter || record.priority === priorityFilter;
            
            const matchesDateFrom = !dateFrom || record.date >= dateFrom;
            const matchesDateTo = !dateTo || record.date <= dateTo;
            
            return matchesSearch && matchesType && matchesStatus && matchesPriority && matchesDateFrom && matchesDateTo;
        });

        console.log('Filtered results:', filteredData.length, 'records');
        displayAnnouncementData(filteredData);
    }

    function clearAnnouncementFilters() {
        document.getElementById('announcementSearchInput').value = '';
        document.getElementById('announcementTypeFilter').value = '';
        document.getElementById('announcementStatusFilter').value = '';
        document.getElementById('announcementPriorityFilter').value = '';
        document.getElementById('announcementDateFrom').value = '';
        document.getElementById('announcementDateTo').value = '';
        displayAnnouncementData(announcementData);
    }

    function showAddAnnouncementModal() {
        document.getElementById('announcementModalTitle').textContent = 'Add Announcement';
        document.getElementById('announcementForm').reset();
        document.getElementById('announcementId').value = '';
        document.getElementById('announcementModal').style.display = 'block';
        
        // Focus on the title field
        setTimeout(() => {
            document.getElementById('announcementTitle').focus();
        }, 100);
        
        // Add keyboard shortcut for save (Ctrl+S)
        document.addEventListener('keydown', handleAnnouncementKeyboardShortcuts);
    }

    function editAnnouncement(id) {
        const announcement = announcementData.find(a => a.id == id);
        if (!announcement) return;

        document.getElementById('announcementModalTitle').textContent = 'Edit Announcement';
        document.getElementById('announcementId').value = announcement.id;
        document.getElementById('announcementTitle').value = announcement.title;
        document.getElementById('announcementType').value = announcement.type;
        document.getElementById('announcementPriority').value = announcement.priority;
        document.getElementById('announcementDate').value = announcement.date;
        document.getElementById('announcementStatus').value = announcement.status;
        document.getElementById('announcementContent').value = announcement.content;
        document.getElementById('announcementNotes').value = announcement.notes || '';
        document.getElementById('announcementModal').style.display = 'block';
    }

    function viewAnnouncement(id) {
        const announcement = announcementData.find(a => a.id == id);
        if (!announcement) return;

        document.getElementById('viewAnnouncementTitle').textContent = announcement.title;
        document.getElementById('viewAnnouncementType').textContent = announcement.type;
        document.getElementById('viewAnnouncementPriority').textContent = announcement.priority;
        document.getElementById('viewAnnouncementStatus').textContent = announcement.status;
        document.getElementById('viewAnnouncementDate').textContent = formatDate(announcement.date);
        document.getElementById('viewAnnouncementContent').textContent = announcement.content;
        document.getElementById('viewAnnouncementNotes').textContent = announcement.notes || 'No notes';
        document.getElementById('viewAnnouncementModal').style.display = 'block';
    }

    async function saveAnnouncement(continueAfterSave = false) {
        const id = document.getElementById('announcementId').value;
        const formData = {
            title: document.getElementById('announcementTitle').value,
            type: document.getElementById('announcementType').value,
            priority: document.getElementById('announcementPriority').value,
            date: document.getElementById('announcementDate').value,
            status: document.getElementById('announcementStatus').value,
            content: document.getElementById('announcementContent').value,
            notes: document.getElementById('announcementNotes').value
        };

        if (!formData.title || !formData.content || !formData.date) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }

        try {
            const url = id ? `api/announcements.php?action=update&id=${id}` : 'api/announcements.php?action=add';
            const method = id ? 'PUT' : 'POST';
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
            
            if (result.success) {
                const message = id ? 'Announcement updated successfully' : 'Announcement created successfully';
                showNotification(message, 'success');
                
                if (continueAfterSave) {
                    // Reset form for new announcement
                    document.getElementById('announcementForm').reset();
                    document.getElementById('announcementId').value = '';
                    document.getElementById('announcementModalTitle').textContent = 'Add Another Announcement';
                    
                    // Focus on title field
                    setTimeout(() => {
                        document.getElementById('announcementTitle').focus();
                    }, 100);
                    
                    // Reload data to show the new announcement
                    loadAnnouncementData();
                } else {
                    // Close modal and reload data
                    closeAnnouncementModal();
                    loadAnnouncementData();
                }
            } else {
                showNotification(result.error || 'Error saving announcement', 'error');
            }
        } catch (error) {
            console.error('Error saving announcement:', error);
            showNotification('Error saving announcement', 'error');
        }
    }

    // New function specifically for Save & Continue
    function saveAndContinueAnnouncement() {
        saveAnnouncement(true);
    }

    function confirmDeleteAnnouncement(id) {
        const announcement = announcementData.find(a => a.id == id);
        if (!announcement) return;

        if (confirm(`Are you sure you want to delete the announcement "${announcement.title}"?\n\nThis action cannot be undone.`)) {
            deleteAnnouncement(id);
        }
    }

    async function deleteAnnouncement(id) {
        try {
            const response = await fetch(`api/announcements.php?action=delete&id=${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (result.success) {
                showNotification('Announcement deleted successfully', 'success');
                loadAnnouncementData();
            } else {
                showNotification(result.error || 'Error deleting announcement', 'error');
            }
        } catch (error) {
            console.error('Error deleting announcement:', error);
            showNotification('Error deleting announcement', 'error');
        }
    }

    function closeAnnouncementModal() {
        document.getElementById('announcementModal').style.display = 'none';
        // Remove keyboard shortcut listener
        document.removeEventListener('keydown', handleAnnouncementKeyboardShortcuts);
    }

    function handleAnnouncementKeyboardShortcuts(event) {
        // Ctrl+S or Cmd+S to save
        if ((event.ctrlKey || event.metaKey) && event.key === 's') {
            event.preventDefault();
            saveAnnouncement();
        }
        // Escape to close
        if (event.key === 'Escape') {
            closeAnnouncementModal();
        }
    }

    function closeViewAnnouncementModal() {
        document.getElementById('viewAnnouncementModal').style.display = 'none';
    }

    function editAnnouncementFromView() {
        closeViewAnnouncementModal();
        const announcementId = document.getElementById('announcementId').value;
        if (announcementId) {
            editAnnouncement(announcementId);
        }
    }

    function toggleAnnouncementSelection(id) {
        if (selectedAnnouncementIds.has(id)) {
            selectedAnnouncementIds.delete(id);
        } else {
            selectedAnnouncementIds.add(id);
        }
        
        updateAnnouncementBulkActions();
    }

    function updateAnnouncementBulkActions() {
        const bulkActions = document.getElementById('announcementBulkActions');
        const selectedCount = document.getElementById('selectedAnnouncementCount');
        
        if (selectedAnnouncementIds.size > 0) {
            bulkActions.style.display = 'flex';
            selectedCount.textContent = selectedAnnouncementIds.size;
        } else {
            bulkActions.style.display = 'none';
        }
    }

    async function bulkUpdateAnnouncementStatus(status) {
        if (selectedAnnouncementIds.size === 0) return;

        try {
            const promises = Array.from(selectedAnnouncementIds).map(id => {
                const announcement = announcementData.find(a => a.id == id);
                if (!announcement) return Promise.resolve();

                return fetch(`api/announcements.php?action=update&id=${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        ...announcement,
                        status: status
                    })
                });
            });

            await Promise.all(promises);
            
            showNotification(`Successfully updated ${selectedAnnouncementIds.size} announcements to ${status} status`, 'success');
            selectedAnnouncementIds.clear();
            updateAnnouncementBulkActions();
            loadAnnouncementData();
        } catch (error) {
            console.error('Error updating announcement status:', error);
            showNotification('Error updating announcement status', 'error');
        }
    }

    async function bulkDeleteAnnouncements() {
        if (selectedAnnouncementIds.size === 0) return;

        if (!confirm(`Are you sure you want to delete ${selectedAnnouncementIds.size} selected announcements?\n\nThis action cannot be undone.`)) {
            return;
        }

        try {
            const promises = Array.from(selectedAnnouncementIds).map(id => 
                fetch(`api/announcements.php?action=delete&id=${id}`, {
                    method: 'DELETE'
                })
            );

            await Promise.all(promises);
            
            showNotification(`Successfully deleted ${selectedAnnouncementIds.size} announcements`, 'success');
            selectedAnnouncementIds.clear();
            updateAnnouncementBulkActions();
            loadAnnouncementData();
        } catch (error) {
            console.error('Error deleting announcements:', error);
            showNotification('Error deleting announcements', 'error');
        }
    }

    function exportAnnouncements() {
        // Implementation for exporting announcements
        showNotification('Export functionality will be implemented soon', 'info');
    }

    // Setup announcement filters
    function setupAnnouncementFilters() {
        const filters = [
            'announcementSearchInput',
            'announcementTypeFilter',
            'announcementStatusFilter',
            'announcementPriorityFilter',
            'announcementDateFrom',
            'announcementDateTo'
        ];

        filters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('input', filterAnnouncementData);
                filter.addEventListener('change', filterAnnouncementData);
            }
        });
    }


    function toggleAllAttendanceSelection() {
        const selectAll = document.getElementById('selectAllAttendance');
        const checkboxes = document.querySelectorAll('.attendance-checkbox');
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = selectAll.checked;
        });
        
        updateAttendanceSelection();
    }

    function updateAttendanceSelection() {
        const checkboxes = document.querySelectorAll('.attendance-checkbox:checked');
        const bulkActions = document.getElementById('attendanceBulkActions');
        const bulkCount = document.querySelector('#attendanceBulkActions .bulk-count');
        
        selectedAttendanceIds.clear();
        checkboxes.forEach(checkbox => {
            selectedAttendanceIds.add(parseInt(checkbox.value));
        });
        
        if (selectedAttendanceIds.size > 0) {
            bulkActions.style.display = 'flex';
            bulkCount.textContent = `${selectedAttendanceIds.size} selected`;
        } else {
            bulkActions.style.display = 'none';
        }
    }

    async function exportAttendanceData() {
        try {
            const response = await fetch('api/attendance.php?action=list&limit=1000');
            const data = await response.json();
            
            if (data.success) {
                const csv = convertToCSV(data.data, [
                    'service_name', 'service_date', 'total_attendance', 
                    'first_time_visitors', 'children_count', 'adults_count', 
                    'seniors_count', 'notes'
                ]);
                
                downloadCSV(csv, 'attendance_data.csv');
                showNotification('Attendance data exported successfully', 'success');
            } else {
                showNotification('Error exporting data', 'error');
            }
        } catch (error) {
            console.error('Error exporting attendance data:', error);
            showNotification('Error exporting data', 'error');
        }
    }

    async function exportSelectedAttendance() {
        if (selectedAttendanceIds.size === 0) {
            showNotification('Please select attendance records to export', 'error');
            return;
        }

        const selectedData = attendanceData.filter(record => selectedAttendanceIds.has(record.id));
        const csv = convertToCSV(selectedData, [
            'service_name', 'service_date', 'total_attendance', 
            'first_time_visitors', 'children_count', 'adults_count', 
            'seniors_count', 'notes'
        ]);
        
        downloadCSV(csv, 'selected_attendance_data.csv');
        showNotification('Selected attendance data exported successfully', 'success');
    }

    async function deleteSelectedAttendance() {
        if (selectedAttendanceIds.size === 0) {
            showNotification('Please select attendance records to delete', 'error');
            return;
        }

        if (!confirm(`Are you sure you want to delete ${selectedAttendanceIds.size} attendance records?`)) {
            return;
        }

        try {
            const deletePromises = Array.from(selectedAttendanceIds).map(id => 
                fetch(`api/attendance.php?action=delete&id=${id}`, { method: 'DELETE' })
            );

            await Promise.all(deletePromises);
            
            showNotification('Selected attendance records deleted successfully', 'success');
            selectedAttendanceIds.clear();
            loadAttendanceData();
        } catch (error) {
            console.error('Error deleting selected attendance:', error);
            showNotification('Error deleting selected records', 'error');
        }
    }

    // Export Functions
    async function exportFinancialReport() {
        try {
            const dateFrom = document.getElementById('financialDateFrom')?.value || '';
            const dateTo = document.getElementById('financialDateTo')?.value || '';
            
            let url = 'api/reports.php?type=financial';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.success) {
                const csv = convertFinancialReportToCSV(data.data);
                downloadCSV(csv, 'financial_report.csv');
            } else {
                alert('Error exporting financial report: ' + data.error);
            }
        } catch (error) {
            console.error('Error exporting financial report:', error);
            alert('Error exporting financial report');
        }
    }

    function convertFinancialReportToCSV(data) {
        const headers = ['Category', 'Amount'];
        const csvRows = [headers.join(',')];
        
        csvRows.push(['Tithes', data.tithes].join(','));
        csvRows.push(['Offerings', data.offerings].join(','));
        csvRows.push(['Dues', data.dues].join(','));
        csvRows.push(['Special Giving', data.special].join(','));
        csvRows.push(['Total', data.total].join(','));
        
        return csvRows.join('\n');
    }

    async function exportMembershipReport() {
        try {
            const response = await fetch('api/reports.php?type=membership');
            const data = await response.json();

            if (data.success) {
                const csv = convertMembershipReportToCSV(data.data);
                downloadCSV(csv, 'membership_report.csv');
            } else {
                alert('Error exporting membership report: ' + data.error);
            }
        } catch (error) {
            console.error('Error exporting membership report:', error);
            alert('Error exporting membership report');
        }
    }

    function convertMembershipReportToCSV(data) {
        const headers = ['Metric', 'Count'];
        const csvRows = [headers.join(',')];
        
        csvRows.push(['Total Members', data.total].join(','));
        csvRows.push(['Active Members', data.active].join(','));
        csvRows.push(['New This Month', data.new_this_month].join(','));
        csvRows.push(['Visitors', data.visitors].join(','));
        csvRows.push(['Prospects', data.prospects].join(','));
        
        return csvRows.join('\n');
    }

    async function exportEventsReport() {
        try {
            const dateFrom = document.getElementById('eventsDateFrom')?.value || '';
            const dateTo = document.getElementById('eventsDateTo')?.value || '';
            
            let url = 'api/reports.php?type=events';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.success) {
                const csv = convertEventsReportToCSV(data.data);
                downloadCSV(csv, 'events_report.csv');
            } else {
                alert('Error exporting events report: ' + data.error);
            }
        } catch (error) {
            console.error('Error exporting events report:', error);
            alert('Error exporting events report');
        }
    }

    function convertEventsReportToCSV(data) {
        const headers = ['Event Type', 'Count'];
        const csvRows = [headers.join(',')];
        
        csvRows.push(['Total Events', data.total].join(','));
        csvRows.push(['Regular Services', data.regular].join(','));
        csvRows.push(['Special Events', data.special].join(','));
        csvRows.push(['Ministry Events', data.ministry].join(','));
        csvRows.push(['Community Events', data.community].join(','));
        
        return csvRows.join('\n');
    }

    async function exportAttendanceReport() {
        try {
            const dateFrom = document.getElementById('attendanceDateFrom')?.value || '';
            const dateTo = document.getElementById('attendanceDateTo')?.value || '';
            
            let url = 'api/reports.php?type=attendance';
            if (dateFrom) url += `&date_from=${dateFrom}`;
            if (dateTo) url += `&date_to=${dateTo}`;

            const response = await fetch(url);
            const data = await response.json();

            if (data.success) {
                const csv = convertAttendanceReportToCSV(data.data);
                downloadCSV(csv, 'attendance_report.csv');
            } else {
                alert('Error exporting attendance report: ' + data.error);
            }
        } catch (error) {
            console.error('Error exporting attendance report:', error);
            alert('Error exporting attendance report');
        }
    }

    function convertAttendanceReportToCSV(data) {
        const headers = ['Metric', 'Value'];
        const csvRows = [headers.join(',')];
        
        csvRows.push(['Total Services', data.total_services].join(','));
        csvRows.push(['Average Attendance', data.avg_attendance].join(','));
        csvRows.push(['Peak Attendance', data.peak_attendance].join(','));
        
        return csvRows.join('\n');
    }

    function downloadCSV(csv, filename) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    // Print Functions
    function printFinancialReport() {
        window.print();
    }

    function printMembershipReport() {
        window.print();
    }

    function printEventsReport() {
        window.print();
    }

    function printAttendanceReport() {
        window.print();
    }

    // Print Financial Overview
    function printFinancialOverview() {
        // Create a printable version of the financial overview
        const financialSection = document.getElementById('financial');
        if (!financialSection) {
            alert('Financial data not found');
            return;
        }

        // Create a new window for printing
        const printWindow = window.open('', '_blank');
        const currentDate = new Date().toLocaleDateString();
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Financial Report - ${currentDate}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .report-header { text-align: center; margin-bottom: 30px; }
                    .report-title { font-size: 24px; font-weight: bold; color: #e67e22; }
                    .report-date { font-size: 14px; color: #666; margin-top: 5px; }
                    .financial-cards { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 30px; }
                    .financial-card { border: 1px solid #ddd; padding: 20px; border-radius: 8px; flex: 1; min-width: 200px; }
                    .card-icon { font-size: 24px; color: #e67e22; margin-bottom: 10px; }
                    .card-content h3 { margin: 0 0 10px 0; font-size: 18px; }
                    .card-content p { margin: 0 0 10px 0; color: #666; }
                    .card-amount { font-size: 20px; font-weight: bold; color: #e67e22; }
                    .card-period { font-size: 12px; color: #999; margin-top: 5px; }
                    .financial-summary { margin-top: 30px; }
                    .summary-cards { display: flex; flex-wrap: wrap; gap: 15px; }
                    .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; flex: 1; min-width: 150px; text-align: center; }
                    .summary-card.grand-total { background-color: #f8f9fa; border-color: #e67e22; }
                    .summary-label { display: block; font-size: 12px; color: #666; margin-bottom: 5px; }
                    .summary-value { display: block; font-size: 18px; font-weight: bold; color: #e67e22; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <div class="report-header">
                    <div class="report-title">Financial Management Report</div>
                    <div class="report-date">Generated on: ${currentDate}</div>
                </div>
                ${financialSection.innerHTML}
            </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.focus();
        
        // Wait for content to load, then print
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    }